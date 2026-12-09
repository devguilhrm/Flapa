package com.asagitech.management.nonconformities.adapters.out.persistence;

import com.asagitech.management.nonconformities.application.TreatmentRepository;
import com.asagitech.management.nonconformities.domain.Nonconformity;
import com.asagitech.management.nonconformities.domain.TreatmentCycle;
import com.asagitech.management.nonconformities.domain.TreatmentState;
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
  public Nonconformity load(UUID id) {
    var row = get(id);
    return new Nonconformity(
        id,
        (UUID) row.get("frente_trabalho_id"),
        (UUID) row.get("responsavel_id"),
        TreatmentState.valueOf((String) row.get("situacao")),
        ((Number) row.get("versao")).longValue());
  }

  @Override
  public Map<String, Object> get(UUID id) {
    return jdbc
        .sql(
            """
select n.*,o.frente_trabalho_id,
(select c.id from ciclo_tratamento c where c.nao_conformidade_id=n.id and c.encerrado_em is null) as "cycleId" from nao_conformidade n join resposta_ordem_servico a on a.id=n.resposta_origem_id
join revisao_ordem_servico r on r.id=a.revisao_id join ordem_servico o on o.id=r.ordem_servico_id where n.id=?
""")
        .param(id)
        .query()
        .listOfRows()
        .stream()
        .findFirst()
        .orElseThrow(() -> missing());
  }

  @Override
  public List<Map<String, Object>> list(
      UUID front, UUID responsible, String status, int limit, int offset) {
    var sql =
        new StringBuilder(
            """
select n.*,o.frente_trabalho_id,
(select c.id from ciclo_tratamento c where c.nao_conformidade_id=n.id and c.encerrado_em is null) as "cycleId"
from nao_conformidade n join resposta_ordem_servico a on a.id=n.resposta_origem_id
join revisao_ordem_servico r on r.id=a.revisao_id join ordem_servico o on o.id=r.ordem_servico_id
where o.frente_trabalho_id=:front
""");
    if (responsible != null) sql.append(" and n.responsavel_id=:responsible");
    if (status != null) sql.append(" and n.situacao=:status");
    sql.append(" order by n.aberta_em,n.id limit :limit offset :offset");
    var query =
        jdbc.sql(sql.toString())
            .param("front", front)
            .param("limit", limit)
            .param("offset", offset);
    if (responsible != null) query.param("responsible", responsible);
    if (status != null) query.param("status", status);
    return query.query().listOfRows();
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
  public TreatmentCycle cycle(UUID cycle) {
    var executors =
        new HashSet<>(
            jdbc.sql("select executada_por_id from acao_corretiva where ciclo_tratamento_id=?")
                .param(cycle)
                .query(UUID.class)
                .list());
    return jdbc.sql("select * from ciclo_tratamento where id=?")
        .param(cycle)
        .query(
            (row, index) ->
                new TreatmentCycle(
                    cycle,
                    row.getObject("nao_conformidade_id", UUID.class),
                    row.getTimestamp("submetido_em") == null
                        ? null
                        : row.getTimestamp("submetido_em").toInstant(),
                    row.getTimestamp("encerrado_em") == null
                        ? null
                        : row.getTimestamp("encerrado_em").toInstant(),
                    executors))
        .optional()
        .orElse(null);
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
