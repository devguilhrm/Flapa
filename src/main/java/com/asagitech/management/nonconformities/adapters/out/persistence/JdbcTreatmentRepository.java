package com.asagitech.management.nonconformities.adapters.out.persistence;

import com.asagitech.management.nonconformities.api.TreatmentCommands.CorrectionFile;
import com.asagitech.management.nonconformities.api.TreatmentFilter;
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

  private static final String CONTEXT =
      """
      select n.*,r.id as "sourceRevisionId",o.frente_trabalho_id,o.id as "orderId",o.equipamento_id as "equipmentId",
      current_revision.id as "currentRevisionId",current_revision.situacao as "currentRevisionStatus",
      e.frota as "fleetNumber",m.nome as "equipmentName",i.descricao as "itemDescription",
      component.nome as "componentName",defect.nome as "defectTypeName",responsible.nome as "responsibleName",
      latest_action.descricao as "actionDescription",latest_action.executada_por_id as "executorId",
      (select c.id from ciclo_tratamento c where c.nao_conformidade_id=n.id and c.encerrado_em is null) as "cycleId"
      from nao_conformidade n join resposta_ordem_servico a on a.id=n.resposta_origem_id
      join item_checklist i on i.id=a.item_id
      join revisao_ordem_servico r on r.id=a.revisao_id join ordem_servico o on o.id=r.ordem_servico_id
      left join lateral(select id,situacao from revisao_ordem_servico where ordem_servico_id=o.id order by numero desc limit 1) current_revision on true
      join equipamento e on e.id=o.equipamento_id join modelo_equipamento m on m.id=e.modelo_id
      join componente component on component.id=n.componente_id join tipo_defeito defect on defect.id=n.tipo_defeito_id
      left join usuario responsible on responsible.id=n.responsavel_id
      left join lateral (select action.* from acao_corretiva action join ciclo_tratamento cycle
        on cycle.id=action.ciclo_tratamento_id where cycle.nao_conformidade_id=n.id
        order by cycle.numero desc,action.concluida_em desc,action.id limit 1) latest_action on true
      """;
  private final JdbcClient jdbc;
  private final com.asagitech.management.nonconformities.application.NonconformityEvents events;

  public JdbcTreatmentRepository(JdbcClient jdbc, com.asagitech.management.nonconformities.application.NonconformityEvents events) {
    this.jdbc = jdbc;
    this.events = events;
  }

  @Override
  public Nonconformity load(UUID id) {
    var row = get(id);
    return new Nonconformity(
        id,
        (UUID) row.get("frente_trabalho_id"),
        (UUID) row.get("responsavel_id"),
        TreatmentState.valueOf((String) row.get("situacao")),
        ((Number) row.get("versao")).longValue(),
        Nonconformity.Severity.valueOf((String) row.get("criticidade")));
  }

  @Override
  public Map<String, Object> get(UUID id) {
    var row =
        jdbc.sql(CONTEXT + " where n.id=?").param(id).query().listOfRows().stream()
            .findFirst()
            .orElseThrow(() -> missing());
    var result = new LinkedHashMap<>(row);
    result.put(
        "history",
        jdbc.sql(
                """
                select h.id,h.ator_id as "actorId",u.nome as "actorName",h.acao as action,
                h.observacao as observation,h.ocorrido_em as "occurredAt" from historico_nao_conformidade h
                join usuario u on u.id=h.ator_id where h.nao_conformidade_id=? order by h.ocorrido_em,h.id
                """)
            .param(id)
            .query()
            .listOfRows());
    var cycles =
        jdbc.sql(
                """
                select id,numero as number,iniciado_em as "startedAt",submetido_em as "submittedAt",
                encerrado_em as "closedAt",justificativa_sem_evidencia as "absenceReason" from ciclo_tratamento where nao_conformidade_id=? order by numero
                """)
            .param(id)
            .query()
            .listOfRows();
    for (var cycle : cycles) {
      cycle.put(
          "actions",
          jdbc.sql(
                  """
                  select a.id,a.executada_por_id as "executorId",u.nome as "executorName",
                  a.descricao as description,a.iniciada_em as "startedAt",a.concluida_em as "completedAt"
                  from acao_corretiva a join usuario u on u.id=a.executada_por_id
                  where a.ciclo_tratamento_id=? order by a.iniciada_em,a.id
                  """)
              .param(cycle.get("id"))
              .query()
              .listOfRows());
      cycle.put(
          "evidence",
          jdbc.sql(
                  """
                  select id,nome as name,tipo_conteudo as "contentType",sha256,recebida_em as "uploadedAt"
                  from evidencia_correcao where ciclo_tratamento_id=? order by recebida_em,id
                  """)
              .param(cycle.get("id"))
              .query()
              .listOfRows());
      cycle.put(
          "decision",
          jdbc
              .sql(
                  """
                  select v.id,v.validador_id as "verifierId",u.nome as "verifierName",v.resultado as result,
                  v.observacao as observation,v.validada_em as "reviewedAt"
                  from validacao_correcao v join usuario u on u.id=v.validador_id where v.ciclo_tratamento_id=?
                  """)
              .param(cycle.get("id"))
              .query()
              .listOfRows()
              .stream()
              .findFirst()
              .orElse(null));
    }
    result.put(
        "reinspections",
        jdbc.sql(
                """
                select l.id,r.id as "revisionId",o.id as "orderId",o.frente_trabalho_id as "workFrontId",
                u.nome as "inspectorName",o.concluida_em as "completedAt",a.condicao as result,l.vinculada_em as "linkedAt"
                from reinspecao_nc l join resposta_ordem_servico a on a.id=l.resposta_reinspecao_id
                join revisao_ordem_servico r on r.id=a.revisao_id join ordem_servico o on o.id=r.ordem_servico_id
                join usuario u on u.id=o.responsavel_id where l.nao_conformidade_id=? order by l.vinculada_em,l.id
                """)
            .param(id)
            .query()
            .listOfRows());
    result.put("cycles", cycles);
    return result;
  }

  private String conditions(TreatmentFilter filter) {
    var sql = new StringBuilder(" where o.frente_trabalho_id=:front");
    if (filter.responsible() != null) sql.append(" and n.responsavel_id=:responsible");
    if (filter.status() != null) sql.append(" and n.situacao=:status");
    if (filter.query() != null && !filter.query().isBlank())
      sql.append(
          " and position(:q in lower(concat_ws('"
              + " ',n.id::text,n.descricao,e.frota,m.nome,i.descricao,component.nome,defect.nome,responsible.nome)))>0");
    if (filter.equipment() != null) sql.append(" and o.equipamento_id=:equipment");
    if (filter.severity() != null) sql.append(" and n.criticidade=:severity");
    if (filter.from() != null) sql.append(" and n.aberta_em>=:from");
    if (filter.to() != null) sql.append(" and n.aberta_em<:to");
    return sql.toString();
  }

  private JdbcClient.StatementSpec bind(
      JdbcClient.StatementSpec query, UUID front, TreatmentFilter filter) {
    query.param("front", front);
    if (filter.responsible() != null) query.param("responsible", filter.responsible());
    if (filter.status() != null) query.param("status", filter.status());
    if (filter.query() != null && !filter.query().isBlank())
      query.param("q", filter.query().strip().toLowerCase(Locale.ROOT));
    if (filter.equipment() != null) query.param("equipment", filter.equipment());
    if (filter.severity() != null) query.param("severity", filter.severity());
    if (filter.from() != null) query.param("from", Timestamp.from(filter.from()));
    if (filter.to() != null) query.param("to", Timestamp.from(filter.to()));
    return query;
  }

  @Override
  public List<Map<String, Object>> list(UUID front, TreatmentFilter filter, int limit, int offset) {
    return bind(
            jdbc.sql(
                CONTEXT
                    + conditions(filter)
                    + " order by n.aberta_em,n.id limit :limit offset :offset"),
            front,
            filter)
        .param("limit", limit)
        .param("offset", offset)
        .query()
        .listOfRows();
  }

  @Override
  public long count(UUID front, TreatmentFilter filter) {
    return bind(
            jdbc.sql("select count(*) from (" + CONTEXT + conditions(filter) + ") matches"),
            front,
            filter)
        .query(Long.class)
        .single();
  }

  @Override
  public CorrectionFile evidence(UUID id, UUID file) {
    return jdbc.sql(
            """
            select e.* from evidencia_correcao e join ciclo_tratamento c on c.id=e.ciclo_tratamento_id
            where c.nao_conformidade_id=? and e.id=?
            """)
        .params(id, file)
        .query((row, index) ->
            new CorrectionFile(
                file,
                row.getString("nome"),
                row.getString("tipo_conteudo"),
                row.getString("sha256"),
                row.getBytes("conteudo")))
        .optional()
        .orElseThrow(() ->
            new BusinessException(
                BusinessException.Kind.NOT_FOUND,
                "CORRECTION_EVIDENCE_NOT_FOUND",
                "Evidência de correção não encontrada nesta NC."));
  }

  private static final String REINSPECTIONS =
      """
      select answer.id as "responseId",r.id as "revisionId",o.id as "orderId",u.nome as "inspectorName",o.concluida_em as "completedAt"
      from nao_conformidade n join resposta_ordem_servico original on original.id=n.resposta_origem_id
      join revisao_ordem_servico source on source.id=original.revisao_id join ordem_servico origin on origin.id=source.ordem_servico_id
      join ordem_servico o on o.equipamento_id=origin.equipamento_id and o.id<>origin.id
      join revisao_ordem_servico r on r.ordem_servico_id=o.id
      join resposta_ordem_servico answer on answer.revisao_id=r.id and answer.item_id=original.item_id
      join usuario u on u.id=o.responsavel_id
      where n.id=:nc and o.situacao='COMPLETED' and r.situacao='SEALED' and answer.condicao='CONFORMING'
        and o.aberta_em>=n.aberta_em
        and exists(select 1 from confirmacao_manifesto c where c.revisao_id=r.id and c.hash_conteudo=r.sha256)
        and not exists(select 1 from revisao_ordem_servico newer where newer.ordem_servico_id=o.id and newer.numero>r.numero)
        and exists(select 1 from usuario_frente f where f.usuario_id=:actor and f.frente_trabalho_id=o.frente_trabalho_id)
      """;

  @Override
  public List<Map<String, Object>> reinspectionCandidates(
      UUID id, UUID actor, int limit, int offset) {
    return jdbc.sql(
            REINSPECTIONS + " order by o.concluida_em desc,r.id limit :limit offset :offset")
        .param("nc", id)
        .param("actor", actor)
        .param("limit", limit)
        .param("offset", offset)
        .query()
        .listOfRows();
  }

  @Override
  public Optional<Map<String, Object>> eligibleReinspection(UUID id, UUID revision, UUID actor) {
    return jdbc
        .sql(REINSPECTIONS + " and r.id=:revision")
        .param("nc", id)
        .param("actor", actor)
        .param("revision", revision)
        .query()
        .listOfRows()
        .stream()
        .findFirst();
  }

  @Override
  public boolean reinspectionLinked(UUID id, UUID revision) {
    return jdbc.sql(
            "select exists(select 1 from reinspecao_nc l join resposta_ordem_servico a on"
                + " a.id=l.resposta_reinspecao_id where l.nao_conformidade_id=? and"
                + " a.revisao_id=?)")
        .params(id, revision)
        .query(Boolean.class)
        .single();
  }

  @Override
  public void linkReinspection(UUID id, UUID response, UUID actor, Instant now) {
    jdbc.sql("insert into reinspecao_nc values(?,?,?,?,?)")
        .params(UUID.randomUUID(), id, response, actor, Timestamp.from(now))
        .update();
    jdbc.sql("update nao_conformidade set versao=versao+1 where id=?").param(id).update();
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
      UUID id,
      UUID actor,
      String description,
      Instant start,
      Instant end,
      String state,
      String absenceReason,
      CorrectionFile file) {
    UUID cycle = UUID.randomUUID();
    jdbc.sql(
            "insert into"
                + " ciclo_tratamento(id,nao_conformidade_id,numero,iniciado_em,submetido_em,justificativa_sem_evidencia)"
                + " select ?,?,coalesce(max(numero),0)+1,?,null,? from ciclo_tratamento where"
                + " nao_conformidade_id=?")
        .params(cycle, id, Timestamp.from(start), absenceReason, id)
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
    if (file != null)
      jdbc.sql(
              """
              insert into evidencia_correcao(id,ciclo_tratamento_id,enviada_por_id,nome,tipo_conteudo,sha256,conteudo,recebida_em)
              values(?,?,?,?,?,?,?,?)
              """)
          .params(
              file.id(),
              cycle,
              actor,
              file.name(),
              file.contentType(),
              file.sha256(),
              file.content(),
              Timestamp.from(end))
          .update();
    jdbc.sql("update ciclo_tratamento set submetido_em=? where id=?")
        .params(Timestamp.from(end), cycle)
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
        .query((row, index) ->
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
                "select n.versao,n.criticidade,n.responsavel_id,v.id as revision_id,v.ordem_servico_id,o.frente_trabalho_id from nao_conformidade n join"
                    + " resposta_ordem_servico a on a.id=n.resposta_origem_id join"
                    + " revisao_ordem_servico v on v.id=a.revisao_id join ordem_servico o on o.id=v.ordem_servico_id where n.id=?")
            .param(id)
            .query()
            .singleRow();
    events.append(new com.asagitech.management.nonconformities.application.NonconformityEvents.Context(
      id,((Number)row.get("versao")).longValue(),(UUID)row.get("frente_trabalho_id"),(UUID)row.get("ordem_servico_id"),
      (UUID)row.get("revision_id"),(UUID)row.get("responsavel_id"),(String)row.get("criticidade")),actor,action,observation);
  }
}
