package com.asagitech.management.serviceorders.adapters.out.persistence;

import com.asagitech.management.fleet.api.MeterConfiguration.Mode;
import com.asagitech.management.fleet.api.MeterConfiguration;
import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.platform.api.BusinessException;
import com.asagitech.management.serviceorders.application.*;
import com.asagitech.management.serviceorders.domain.ChecklistCompletion;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcRevisionRepository implements RevisionRepository {

  private final JdbcClient jdbc;
  private final PreparationRepository preparations;
  private final com.asagitech.management.fleet.api.EquipmentAccess fleet;
  private final com.asagitech.management.checklists.api.ChecklistDefinition checklists;

  public JdbcRevisionRepository(
      JdbcClient jdbc,
      PreparationRepository preparations,
      com.asagitech.management.fleet.api.EquipmentAccess fleet,
      com.asagitech.management.checklists.api.ChecklistDefinition checklists) {
    this.jdbc = jdbc;
    this.preparations = preparations;
    this.fleet = fleet;
    this.checklists = checklists;
  }

  @Override
  public RevisionDetails create(UUID orderId, UUID id, UUID checklistVersionId, UUID actorId) {
    String state =
        jdbc.sql("select situacao from ordem_servico where id=? for update")
            .param(orderId)
            .query(String.class)
            .single();
    if (state.equals("CANCELLED"))
      throw new BusinessException(CONFLICT, "ORDER_CANCELLED", "Ordem cancelada.");
    UUID equipmentId =
        jdbc.sql("select equipamento_id from ordem_servico where id=?")
            .param(orderId)
            .query(UUID.class)
            .single();
    if (jdbc.sql("select exists(select 1 from revisao_ordem_servico where id=?)")
        .param(id)
        .query(Boolean.class)
        .single()) {
      var existing = get(id);
      if (!existing.orderId().equals(orderId)
          || !existing.checklistVersionId().equals(checklistVersionId)) {
        throw new BusinessException(CONFLICT, "IDEMPOTENCY_CONFLICT", "Revisão já utilizada.");
      }
      return existing;
    }
    // Elegibilidade atual rege novas execuções; o replay recupera a revisão
    // preservada mesmo depois de uma nova publicação arquivar seu checklist.
    boolean eligible =
        checklists.eligible(checklistVersionId, fleet.current(equipmentId).categoryId());
    if (!eligible)
      throw new BusinessException(
          INVALID, "CHECKLIST_INELIGIBLE", "Checklist incompatível com o equipamento.");
    if (jdbc.sql("select exists(select 1 from revisao_ordem_servico where ordem_servico_id=?)")
        .param(orderId)
        .query(Boolean.class)
        .single())
      throw new BusinessException(
          CONFLICT,
          "RECTIFICATION_REQUIRED",
          "Use a retificação para preservar a origem e o motivo.");
    jdbc.sql(
            """
            insert into revisao_ordem_servico(id, ordem_servico_id, versao_checklist_id, numero, situacao,versao,criada_por_id,criada_em)
            select ?, ?, ?, coalesce(max(numero),0)+1, 'DRAFT', 1, ?, now()
            from revisao_ordem_servico where ordem_servico_id=?
            """)
        .params(id, orderId, checklistVersionId, actorId, orderId)
        .update();
    return get(id);
  }

  @Override
  public RevisionDetails rectify(UUID sourceId, UUID id, UUID actorId, String reason) {
    lock(sourceId);
    var source = get(sourceId);
    var previous =
        jdbc.sql(
                "select revisao_origem_id,motivo_retificacao from revisao_ordem_servico where id=?")
            .param(id)
            .query()
            .listOfRows();
    if (!previous.isEmpty()) {
      if (!sourceId.equals(previous.getFirst().get("revisao_origem_id"))
          || !reason.equals(previous.getFirst().get("motivo_retificacao")))
        throw new BusinessException(CONFLICT, "IDEMPOTENCY_CONFLICT", "Revisão já utilizada.");
      return get(id);
    }
    UUID latest =
        jdbc.sql(
                "select id from revisao_ordem_servico where ordem_servico_id=? order by numero desc"
                    + " limit 1")
            .param(source.orderId())
            .query(UUID.class)
            .single();
    source.toDomain().requireRectifiable(latest, reason);
    jdbc.sql(
            """
            insert into revisao_ordem_servico(id,ordem_servico_id,versao_checklist_id,numero,situacao,versao,criada_por_id,criada_em,revisao_origem_id,motivo_retificacao)
            select ?,ordem_servico_id,versao_checklist_id,numero+1,'DRAFT',1,?,now(),id,? from revisao_ordem_servico where id=?
            """)
        .params(id, actorId, reason, sourceId)
        .update();
    jdbc.sql(
            """
            insert into resposta_ordem_servico(id,revisao_id,item_id,condicao,observacao,respondida_em)
            select gen_random_uuid(),?,item_id,condicao,observacao,respondida_em from resposta_ordem_servico where revisao_id=?
            """)
        .params(id, sourceId)
        .update();
    jdbc.sql(
            """
            insert into evidencia_resposta(id,resposta_id,nome_original,tipo_conteudo,sha256,conteudo,criada_em)
            select gen_random_uuid(),target.id,e.nome_original,e.tipo_conteudo,e.sha256,e.conteudo,e.criada_em
            from evidencia_resposta e join resposta_ordem_servico old on old.id=e.resposta_id
            join resposta_ordem_servico target on target.item_id=old.item_id and target.revisao_id=? where old.revisao_id=?
            and not exists(select 1 from evidencia_removida removed where removed.evidencia_id=e.id)
            """)
        .params(id, sourceId)
        .update();
    return get(id);
  }

  @Override
  public RevisionDetails get(UUID id) {
    var responses =
        jdbc.sql(
                "select item_id,condicao,observacao from resposta_ordem_servico where revisao_id=?"
                    + " order by item_id")
            .param(id)
            .query((row, index) ->
                new RevisionDetails.Response(
                    row.getObject(1, UUID.class),
                    ChecklistCompletion.Condition.valueOf(row.getString(2)),
                    row.getString(3)))
            .list();
    return jdbc.sql("select * from revisao_ordem_servico where id=?")
        .param(id)
        .query((row, index) ->
            new RevisionDetails(
                row.getObject("id", UUID.class),
                row.getObject("ordem_servico_id", UUID.class),
                row.getObject("versao_checklist_id", UUID.class),
                row.getLong("versao"),
                row.getString("situacao"),
                row.getString("sha256"),
                responses))
        .optional()
        .orElseThrow(() ->
            new BusinessException(NOT_FOUND, "REVISION_NOT_FOUND", "Revisão não encontrada."));
  }

  @Override
  public void lock(UUID id) {
    UUID orderId =
        jdbc.sql("select ordem_servico_id from revisao_ordem_servico where id=?")
            .param(id)
            .query(UUID.class)
            .optional()
            .orElseThrow(() ->
                new BusinessException(NOT_FOUND, "REVISION_NOT_FOUND", "Revisão não encontrada."));
    String state =
        jdbc.sql("select situacao from ordem_servico where id=? for update")
            .param(orderId)
            .query(String.class)
            .single();
    if (state.equals("CANCELLED"))
      throw new BusinessException(CONFLICT, "ORDER_CANCELLED", "Ordem cancelada.");
    jdbc.sql("select id from revisao_ordem_servico where id=? for update")
        .param(id)
        .query(UUID.class)
        .single();
  }

  @Override
  public List<ChecklistCompletion.Item> items(UUID id) {
    return checklists.items(get(id).checklistVersionId()).stream()
        .map(i ->
            new ChecklistCompletion.Item(
                i.id(),
                i.required(),
                i.allowsNotApplicable(),
                i.observationRequired(),
                i.evidenceRequired()))
        .toList();
  }

  @Override
  public Map<UUID, ChecklistCompletion.Answer> answers(UUID id) {
    var answers = new LinkedHashMap<UUID, ChecklistCompletion.Answer>();
    jdbc.sql(
            """
            select r.*, exists(select 1 from evidencia_resposta e where e.resposta_id=r.id
                and not exists(select 1 from evidencia_removida removed where removed.evidencia_id=e.id)) as evidencia
            from resposta_ordem_servico r where revisao_id=?
            """)
        .param(id)
        .query((row, index) -> {
          answers.put(
              row.getObject("item_id", UUID.class),
              new ChecklistCompletion.Answer(
                  ChecklistCompletion.Condition.valueOf(row.getString("condicao")),
                  row.getString("observacao"),
                  row.getBoolean("evidencia")));
          return row.getObject("id", UUID.class);
        })
        .list();
    return answers;
  }

  @Override
  public void saveAnswers(UUID id, List<RevisionDetails.Response> responses) {
    for (var answer : responses) {
      jdbc.sql(
              """
              insert into resposta_ordem_servico(id,revisao_id,item_id,condicao,observacao,respondida_em)
              values(?,?,?,?,?,now()) on conflict(revisao_id,item_id)
              do update set condicao=excluded.condicao, observacao=excluded.observacao, respondida_em=excluded.respondida_em
              """)
          .params(
              UUID.randomUUID(),
              id,
              answer.itemId(),
              answer.condition().name(),
              answer.observation() == null ? "" : answer.observation().strip())
          .update();
    }
  }

  @Override
  public void incrementVersion(UUID id) {
    jdbc.sql("update revisao_ordem_servico set versao=versao+1 where id=?").param(id).update();
  }

  @Override
  public boolean evidenceExists(UUID id) {
    return jdbc.sql("select exists(select 1 from evidencia_resposta where id=?)")
        .param(id)
        .query(Boolean.class)
        .single();
  }

  @Override
  public void addEvidence(UUID revisionId, UUID itemId, EvidenceFile file) {
    UUID responseId =
        jdbc.sql("select id from resposta_ordem_servico where revisao_id=? and item_id=?")
            .params(revisionId, itemId)
            .query(UUID.class)
            .optional()
            .orElseThrow(() ->
                new BusinessException(
                    INVALID, "RESPONSE_REQUIRED", "Responda o item antes de anexar o arquivo."));
    jdbc.sql("insert into evidencia_resposta values(?,?,?,?,?,?,now())")
        .params(file.id(), responseId, file.name(), file.contentType(), file.hash(), file.content())
        .update();
  }

  @Override
  public MeterConfiguration meterConfiguration(UUID revisionId) {
    return jdbc.sql("""
        select p.id,p.versao,p.horimetro,p.hodometro from revisao_ordem_servico r
        join politica_medidor_modelo p on p.id=r.politica_medidor_id where r.id=?
        """).param(revisionId)
        .query((row, index) -> new MeterConfiguration(
            row.getObject("id", UUID.class), row.getLong("versao"),
            Mode.valueOf(row.getString("horimetro")),
            Mode.valueOf(row.getString("hodometro"))))
        .optional().orElseGet(MeterConfiguration::unconfigured);
  }

  @Override
  public Map<String, Object> content(UUID id) {
    var content =
        new LinkedHashMap<String, Object>(
            Map.of(
                "checklist",
                jdbc.sql(
                        """
                        select v.id,v.numero as number,m.nome as name
                        from revisao_ordem_servico r join versao_checklist v on v.id=r.versao_checklist_id
                        join modelo_checklist m on m.id=v.modelo_checklist_id where r.id=?
                        """)
                    .param(id)
                    .query()
                    .singleRow(),
                "items",
                jdbc.sql(
                        """
                        select i.*,g.titulo as group_title from item_checklist i join grupo_checklist g on g.id=i.grupo_id
                        join revisao_ordem_servico r on r.versao_checklist_id=g.versao_id where r.id=? order by g.ordem,i.ordem
                        """)
                    .param(id)
                    .query()
                    .listOfRows(),
                "evidence",
                jdbc.sql(
                        """
                        select e.id,a.item_id as "itemId",e.nome_original as name,e.tipo_conteudo as "contentType",e.sha256 as hash
                        from evidencia_resposta e join resposta_ordem_servico a on a.id=e.resposta_id where a.revisao_id=?
                        and not exists(select 1 from evidencia_removida removed where removed.evidencia_id=e.id) order by e.id
                        """)
                    .param(id)
                    .query()
                    .listOfRows(),
                "removedEvidence",
                jdbc.sql(
                        """
                        select removed.evidencia_id as id,removed.ator_id as "actorId",removed.motivo as reason,
                            removed.versao_base as "baseVersion",removed.removida_em as "removedAt"
                        from evidencia_removida removed join evidencia_resposta e on e.id=removed.evidencia_id
                        join resposta_ordem_servico a on a.id=e.resposta_id where a.revisao_id=?
                        order by removed.removida_em,removed.evidencia_id
                        """)
                    .param(id)
                    .query()
                    .listOfRows(),
                "findings",
                jdbc.sql(
                        """
                        select n.id,a.item_id as "itemId",n.componente_id as "componentId",n.tipo_defeito_id as "defectTypeId",n.criticidade as severity,n.descricao as description
                        from nao_conformidade_revisao link join resposta_ordem_servico a on a.id=link.resposta_id join nao_conformidade n on n.id=link.nao_conformidade_id
                        where a.revisao_id=? order by n.id
                        """)
                    .param(id)
                    .query()
                    .listOfRows()));
    content.put("meterConfiguration", meterConfiguration(id));
    content.put("preparation", preparations.current(id).orElse(null));
    return content;
  }

  @Override
  public EvidenceFile evidence(UUID id) {
    return jdbc.sql(
            """
            select e.*,r.revisao_id,r.item_id from evidencia_resposta e join resposta_ordem_servico r on r.id=e.resposta_id where e.id=?
            """)
        .param(id)
        .query((row, index) ->
            new EvidenceFile(
                row.getObject("id", UUID.class),
                row.getObject("revisao_id", UUID.class),
                row.getObject("item_id", UUID.class),
                row.getString("nome_original"),
                row.getString("tipo_conteudo"),
                row.getString("sha256"),
                row.getBytes("conteudo")))
        .optional()
        .orElseThrow(() ->
            new BusinessException(NOT_FOUND, "EVIDENCE_NOT_FOUND", "Evidência não encontrada."));
  }

  @Override
  public Optional<EvidenceRemoval> evidenceRemoval(UUID id) {
    return jdbc.sql(
            "select ator_id,versao_base,motivo from evidencia_removida where evidencia_id=?")
        .param(id)
        .query((row, index) ->
            new EvidenceRemoval(row.getObject(1, UUID.class), row.getLong(2), row.getString(3)))
        .optional();
  }

  @Override
  public void removeEvidence(UUID id, UUID actor, long version, String reason) {
    jdbc.sql(
            "insert into evidencia_removida(evidencia_id,ator_id,versao_base,motivo) values(?,?,?,?)")
        .params(id, actor, version, reason)
        .update();
  }
}
