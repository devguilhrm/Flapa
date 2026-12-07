package com.asagitech.management.analytics.adapters.out.persistence;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.analytics.api.DashboardQuery;
import java.sql.Timestamp;
import java.time.*;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.*;

@Repository
@Profile("!base")
public class JdbcDashboardQuery implements DashboardQuery {
  private final JdbcClient jdbc;
  private final AccessPolicy access;
  private final Clock clock;

  public JdbcDashboardQuery(JdbcClient jdbc, AccessPolicy access, Clock clock) {
    this.jdbc = jdbc;
    this.access = access;
    this.clock = clock;
  }

  @Override
  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  public Map<String, Object> calculate(String subject, UUID front, Instant from, Instant to) {
    if (!from.isBefore(to) || Duration.between(from, to).toDays() > 3660)
      throw new IllegalArgumentException("Informe uma janela de até dez anos.");
    access.requireWorkFront(access.actor(subject), front);
    Instant now = clock.instant();
    var result = new LinkedHashMap<String, Object>();
    result.put("formulaVersion", "flapa-v1");
    result.put("calculatedAt", now);
    result.put("workFrontId", front);
    result.put("fromInclusive", from);
    result.put("toExclusive", to);
    result.put("durationUnit", "hours");
    var population =
        jdbc.sql(
                """
                with population as (
                  select o.id,(select r.id from revisao_ordem_servico r where r.ordem_servico_id=o.id and r.situacao='SEALED' order by r.numero desc limit 1) as revision_id
                  from ordem_servico o where o.frente_trabalho_id=:front and o.situacao<>'CANCELLED'
                  and (select min(selada_em) from revisao_ordem_servico where ordem_servico_id=o.id)>=:start
                  and (select min(selada_em) from revisao_ordem_servico where ordem_servico_id=o.id)<:end
                )
                select (select count(*) from population) as "completedOrders",
                  (select count(*) from population p where exists(select 1 from resposta_ordem_servico a where a.revisao_id=p.revision_id and a.condicao='NONCONFORMING')) as "ordersWithNonconformities",
                  count(*) filter(where a.condicao='CONFORMING') as "conformingAnswers",
                  count(*) filter(where a.condicao='NONCONFORMING') as "nonconformingAnswers",
                  count(*) filter(where a.condicao='NOT_APPLICABLE') as "notApplicableAnswers"
                from resposta_ordem_servico a join population p on p.revision_id=a.revisao_id
                """)
            .param("front", front)
            .param("start", Timestamp.from(from))
            .param("end", Timestamp.from(to))
            .query()
            .singleRow();
    result.putAll(population);
    result.put(
        "ordersWithNonconformitiesRatio",
        ratio(population, "ordersWithNonconformities", "completedOrders"));
    long conforming = ((Number) population.get("conformingAnswers")).longValue();
    long applicable = conforming + ((Number) population.get("nonconformingAnswers")).longValue();
    result.put("conformityRatio", applicable == 0 ? null : (double) conforming / applicable);
    var nc =
        jdbc.sql(
                """
                with scoped as (
                  select n.* from nao_conformidade n join resposta_ordem_servico a on a.id=n.resposta_origem_id
                  join revisao_ordem_servico r on r.id=a.revisao_id join ordem_servico o on o.id=r.ordem_servico_id
                  where o.frente_trabalho_id=:front and n.situacao<>'CANCELLED'
                ), pending as (select * from scoped where situacao<>'COMPLETED')
                select (select count(*) from pending) as "pendingNonconformities",
                  (select count(*) from pending where criticidade='CRITICAL') as "criticalNonconformities",
                  (select count(*) from pending where prazo_conclusao_em<:now) as "overdueNonconformities",
                  (select count(*) from pending where prazo_conclusao_em is null) as "withoutDeadline",
                  (select avg(extract(epoch from (concluida_em-aberta_em))/3600) from scoped where situacao='COMPLETED' and concluida_em>=:start and concluida_em<:end) as "meanTimeToCompletionHours",
                  count(*) as "cohortSize", count(*) filter(where situacao='COMPLETED') as "cohortCompleted",
                  count(*) filter(where exists(select 1 from ciclo_tratamento c where c.nao_conformidade_id=scoped.id)) as "cohortTreated"
                from scoped where aberta_em>=:start and aberta_em<:end
                """)
            .param("front", front)
            .param("start", Timestamp.from(from))
            .param("end", Timestamp.from(to))
            .param("now", Timestamp.from(now))
            .query()
            .singleRow();
    result.putAll(nc);
    result.put("cohortCorrectionRatio", ratio(nc, "cohortCompleted", "cohortSize"));
    result.put("cohortTreatmentRatio", ratio(nc, "cohortTreated", "cohortSize"));
    result.put(
        "equipmentRanking",
        jdbc.sql(
                """
                select o.equipamento_id as "equipmentId",e.frota as "fleetNumber",count(*) as count
                from nao_conformidade n join resposta_ordem_servico a on a.id=n.resposta_origem_id
                join revisao_ordem_servico r on r.id=a.revisao_id join ordem_servico o on o.id=r.ordem_servico_id
                join equipamento e on e.id=o.equipamento_id
                where o.frente_trabalho_id=? and n.aberta_em>=? and n.aberta_em<? and n.situacao<>'CANCELLED'
                group by o.equipamento_id,e.frota order by count(*) desc,e.frota,o.equipamento_id limit 100
                """)
            .params(front, Timestamp.from(from), Timestamp.from(to))
            .query()
            .listOfRows());
    result.put(
        "schedule",
        jdbc.sql(
                """
                select count(*) filter(where a.situacao<>'CANCELLED') as total,
                  count(*) filter(where a.situacao='FULFILLED' and o.situacao='OPEN') as fulfilled,
                  count(*) filter(where a.situacao='RESERVED' and a.fim_previsto<?) as overdue
                from agendamento_ordem_servico a left join ordem_servico o on o.id=a.ordem_servico_id
                where a.frente_trabalho_id=? and a.inicio_previsto>=? and a.inicio_previsto<?
                """)
            .params(Timestamp.from(now), front, Timestamp.from(from), Timestamp.from(to))
            .query()
            .singleRow());
    result.put(
        "recurrence",
        jdbc.sql(
                """
                select o.equipamento_id as "equipmentId",n.componente_id as "componentId",n.tipo_defeito_id as "defectTypeId",count(*) as count
                from nao_conformidade n join resposta_ordem_servico a on a.id=n.resposta_origem_id
                join revisao_ordem_servico r on r.id=a.revisao_id join ordem_servico o on o.id=r.ordem_servico_id
                where o.frente_trabalho_id=? and n.aberta_em>=? and n.aberta_em<? and n.situacao<>'CANCELLED'
                group by o.equipamento_id,n.componente_id,n.tipo_defeito_id having count(*)>=2
                order by count(*) desc,o.equipamento_id,n.componente_id,n.tipo_defeito_id limit 100
                """)
            .params(front, Timestamp.from(from), Timestamp.from(to))
            .query()
            .listOfRows());
    result.put("recurrenceThreshold", 2);
    result.put(
        "productivity",
        jdbc.sql(
                """
                with first_seal as (
                  select distinct on (ordem_servico_id) ordem_servico_id,selada_em,selada_por_id from revisao_ordem_servico
                  where situacao='SEALED' order by ordem_servico_id,numero
                )
                select r.selada_por_id as "actorId",u.nome as name,count(*) as count from first_seal r
                join ordem_servico o on o.id=r.ordem_servico_id left join usuario u on u.id=r.selada_por_id
                where o.frente_trabalho_id=? and o.situacao<>'CANCELLED' and r.selada_em>=? and r.selada_em<?
                group by r.selada_por_id,u.nome order by count(*) desc,u.nome nulls last,r.selada_por_id limit 3
                """)
            .params(front, Timestamp.from(from), Timestamp.from(to))
            .query()
            .listOfRows());
    result.put(
        "activity",
        jdbc.sql(
                """
                select (select count(*) from ordem_servico o where o.frente_trabalho_id=? and o.situacao='OPEN'
                    and not exists(select 1 from revisao_ordem_servico r where r.ordem_servico_id=o.id and r.situacao='SEALED')) as "ordersInExecution",
                  (select count(*) from nao_conformidade n join resposta_ordem_servico a on a.id=n.resposta_origem_id
                    join revisao_ordem_servico r on r.id=a.revisao_id join ordem_servico o on o.id=r.ordem_servico_id
                    where o.frente_trabalho_id=? and n.situacao='AWAITING_REVIEW') as "awaitingReview"
                """)
            .params(front, front)
            .query()
            .singleRow());
    var reliability = new LinkedHashMap<String, Object>();
    reliability.put("status", "UNAVAILABLE");
    reliability.put("mtbfHours", null);
    reliability.put("mttrHours", null);
    reliability.put(
        "reason", "Não há coleta validada de falhas, operação e reparo ativo nesta versão.");
    result.put("reliability", reliability);
    return result;
  }

  private Double ratio(Map<String, Object> values, String numerator, String denominator) {
    long total = ((Number) values.get(denominator)).longValue();
    return total == 0 ? null : ((Number) values.get(numerator)).doubleValue() / total;
  }
}
