package com.asagitech.management.nonconformities.adapters.out.persistence;

import com.asagitech.management.nonconformities.application.TreatmentRepository;
import com.asagitech.management.platform.api.*;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcTreatmentRepository implements TreatmentRepository {
  private final JdbcClient jdbc;
  private final EventOutbox outbox;

  public JdbcTreatmentRepository(JdbcClient jdbc, EventOutbox outbox) {
    this.jdbc = jdbc;
    this.outbox = outbox;
  }

  @Override
  public Map<String, Object> get(UUID id) {
    return jdbc
        .sql(
            """
            select n.*,o.frente_trabalho_id from nao_conformidade n join resposta_ordem_servico a on a.id=n.resposta_origem_id
            join revisao_ordem_servico r on r.id=a.revisao_id join ordem_servico o on o.id=r.ordem_servico_id where n.id=?
            """)
        .param(id)
        .query()
        .listOfRows()
        .stream()
        .findFirst()
        .orElseThrow(() -> missing());
  }

  private BusinessException missing() {
    return new BusinessException(
        BusinessException.Kind.NOT_FOUND,
        "NONCONFORMITY_NOT_FOUND",
        "Não conformidade não encontrada.");
  }

  @Override
  public void lock(UUID id) {
    jdbc.sql("select id from nao_conformidade where id=? for update")
        .param(id)
        .query(UUID.class)
        .optional()
        .orElseThrow(() -> missing());
  }

  @Override
  public void assign(UUID id, UUID responsible, Instant deadline, String state) {
    jdbc.sql(
            "update nao_conformidade set"
                + " responsavel_id=?,prazo_conclusao_em=?,situacao=?,versao=versao+1 where id=?")
        .params(responsible, Timestamp.from(deadline), state, id)
        .update();
  }

  @Override
  public UUID submit(
      UUID id, UUID actor, String description, Instant start, Instant end, String state) {
    UUID cycle = UUID.randomUUID();
    jdbc.sql(
            "insert into ciclo_tratamento(id,nao_conformidade_id,numero,iniciado_em,submetido_em)"
                + " select ?,?,coalesce(max(numero),0)+1,?,? from ciclo_tratamento where"
                + " nao_conformidade_id=?")
        .params(cycle, id, Timestamp.from(start), Timestamp.from(end), id)
        .update();
    jdbc.sql("insert into acao_corretiva values(?,?,?,?,?,?)")
        .params(
            UUID.randomUUID(),
            cycle,
            actor,
            description,
            Timestamp.from(start),
            Timestamp.from(end))
        .update();
    jdbc.sql("update nao_conformidade set situacao=?,versao=versao+1 where id=?")
        .params(state, id)
        .update();
    return cycle;
  }

  @Override
  public boolean isCurrentCycle(UUID id, UUID cycle) {
    return jdbc.sql(
            "select exists(select 1 from ciclo_tratamento where id=? and nao_conformidade_id=? and"
                + " encerrado_em is null and submetido_em is not null)")
        .params(cycle, id)
        .query(Boolean.class)
        .single();
  }

  @Override
  public boolean executedBy(UUID cycle, UUID actor) {
    return jdbc.sql(
            "select exists(select 1 from acao_corretiva where ciclo_tratamento_id=? and"
                + " executada_por_id=?)")
        .params(cycle, actor)
        .query(Boolean.class)
        .single();
  }

  @Override
  public void review(
      UUID id, UUID cycle, UUID actor, boolean approved, String observation, String state) {
    jdbc.sql("insert into validacao_correcao values(?,?,?,?,?,now())")
        .params(UUID.randomUUID(), cycle, actor, approved ? "APPROVED" : "REJECTED", observation)
        .update();
    jdbc.sql("update ciclo_tratamento set encerrado_em=now() where id=?").param(cycle).update();
    jdbc.sql(
            "update nao_conformidade set situacao=?,concluida_em=case when ? then now() else null"
                + " end,versao=versao+1 where id=?")
        .params(state, approved, id)
        .update();
  }

  @Override
  public void recordHistory(UUID id, UUID actor, String action, String observation) {
    jdbc.sql("insert into historico_nao_conformidade values(?,?,?,?,?,now())")
        .params(UUID.randomUUID(), id, actor, action, observation)
        .update();
    var row =
        jdbc.sql(
                "select n.versao,v.ordem_servico_id from nao_conformidade n join"
                    + " resposta_ordem_servico a on a.id=n.resposta_origem_id join"
                    + " revisao_ordem_servico v on v.id=a.revisao_id where n.id=?")
            .param(id)
            .query()
            .singleRow();
    outbox.append(
        id,
        ((Number) row.get("versao")).longValue(),
        (UUID) row.get("ordem_servico_id"),
        actor,
        "NONCONFORMITY_" + action);
  }
}
