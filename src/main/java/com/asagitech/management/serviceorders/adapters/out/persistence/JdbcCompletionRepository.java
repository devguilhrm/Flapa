package com.asagitech.management.serviceorders.adapters.out.persistence;

import com.asagitech.management.serviceorders.application.RevisionRepository;
import com.asagitech.management.nonconformities.api.NonconformityRegistration;
import com.asagitech.management.platform.api.CanonicalManifest;
import com.asagitech.management.serviceorders.application.CompletionRepository;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcCompletionRepository implements CompletionRepository {
  private final JdbcClient jdbc;
  private final RevisionRepository revisions;
  private final com.asagitech.management.serviceorders.application.PreparationRepository
      preparations;
  private final NonconformityRegistration nonconformities;
  private final com.asagitech.management.platform.api.EventOutbox outbox;

  public JdbcCompletionRepository(
      JdbcClient jdbc,
      RevisionRepository revisions,
      com.asagitech.management.serviceorders.application.PreparationRepository preparations,
      com.asagitech.management.platform.api.EventOutbox outbox,
      NonconformityRegistration nonconformities) {
    this.jdbc = jdbc;
    this.revisions = revisions;
    this.preparations = preparations;
    this.outbox = outbox;
    this.nonconformities = nonconformities;
  }

  @Override
  public CanonicalManifest seal(UUID revisionId, UUID actorId, List<Finding> findings) {
    var fields = new ArrayList<String>();
    fields.add("revision");
    fields.add(revisionId.toString());
    jdbc.sql(
            """
select r.ordem_servico_id,r.versao_checklist_id,r.numero,o.equipamento_id,o.frente_trabalho_id,
r.revisao_origem_id,r.motivo_retificacao,r.criada_por_id,e.frota,m.nome as modelo,f.nome as frente from revisao_ordem_servico r join ordem_servico o on o.id=r.ordem_servico_id
join equipamento e on e.id=o.equipamento_id join modelo_equipamento m on m.id=e.modelo_id
join frente_trabalho f on f.id=o.frente_trabalho_id where r.id=?
""")
        .param(revisionId)
        .query(
            (row, index) -> {
              for (String column :
                  List.of(
                      "ordem_servico_id",
                      "versao_checklist_id",
                      "numero",
                      "equipamento_id",
                      "frente_trabalho_id",
                      "frota",
                      "modelo",
                      "frente",
                      "revisao_origem_id",
                      "motivo_retificacao",
                      "criada_por_id")) {
                fields.add(column);
                fields.add(row.getString(column));
              }
              return row.getString(1);
            })
        .single();
    jdbc.sql(
            """
            select r.item_id,i.descricao,r.condicao,r.observacao from resposta_ordem_servico r
            join item_checklist i on i.id=r.item_id where revisao_id=? order by r.item_id
            """)
        .param(revisionId)
        .query(
            (row, index) -> {
              fields.add("answer");
              for (int column = 1; column <= 4; column++) fields.add(row.getString(column));
              return row.getString(1);
            })
        .list();
    jdbc.sql(
"""
select e.id,e.sha256 from evidencia_resposta e join resposta_ordem_servico r on r.id=e.resposta_id
where r.revisao_id=? and not exists(select 1 from evidencia_removida removed where removed.evidencia_id=e.id) order by e.id
""")
        .param(revisionId)
        .query((row, index) -> {
          fields.add("evidence");
          fields.add(row.getString(1));
          fields.add(row.getString(2));
          return row.getString(1);
        })
        .list();
    var meters = revisions.meterConfiguration(revisionId);
    if (meters.id() != null)
      fields.addAll(List.of("politica_medidores", meters.id().toString(), Long.toString(meters.version()),
          meters.hourMeter().name(), meters.odometer().name()));
    preparations
        .current(revisionId)
        .ifPresent(entry -> {
          var preparation = entry.details();
          fields.addAll(
              List.of(
                  "local_execucao",
                  preparation.location(),
                  "operador",
                  preparation.operator(),
                  "observacao_geral",
                  preparation.notes(),
                  "preparacao_id",
                  entry.id().toString(),
                  "preparacao_ator",
                  entry.actorId().toString(),
                  "preparacao_recebida_em",
                  entry.receivedAt().toString()));
          if (preparation.hourMeter() != null)
            fields.addAll(List.of("horimetro_h", preparation.hourMeter().toPlainString()));
          if (preparation.odometer() != null)
            fields.addAll(List.of("hodometro_km", preparation.odometer().toPlainString()));
          if (preparation.observedAt() != null)
            fields.addAll(List.of("leitura_informada_em", preparation.observedAt().toString()));
        });
    fields.add("sealed_by");
    fields.add(actorId.toString());
    for (var finding :
        findings.stream().sorted(Comparator.comparing(f -> f.id().toString())).toList()) {
      fields.addAll(
          List.of(
              "finding",
              finding.id().toString(),
              finding.itemId().toString(),
              finding.componentId().toString(),
              finding.defectTypeId().toString(),
              finding.severity(),
              finding.description()));
      nonconformities.register(
          revisionId,
          actorId,
          new NonconformityRegistration.Finding(
              finding.id(),
              finding.itemId(),
              finding.componentId(),
              finding.defectTypeId(),
              finding.severity(),
              finding.description()));
    }
    var manifest = CanonicalManifest.from(fields);
    jdbc.sql(
            "update revisao_ordem_servico set"
                + " situacao='SEALED',versao=versao+1,selada_em=now(),selada_por_id=?,manifesto=?,sha256=?"
                + " where id=?")
        .params(actorId, manifest.content(), manifest.hash(), revisionId)
        .update();
    var row =
        jdbc.sql("select ordem_servico_id,versao from revisao_ordem_servico where id=?")
            .param(revisionId)
            .query()
            .singleRow();
    outbox.append(
        revisionId,
        ((Number) row.get("versao")).longValue(),
        (UUID) row.get("ordem_servico_id"),
        actorId,
        "REVISION_SEALED");
    return manifest;
  }

  @Override
  public boolean matchesSeal(UUID revisionId, UUID actorId, List<Finding> findings) {
    if (!jdbc.sql(
            "select exists(select 1 from revisao_ordem_servico where id=? and selada_por_id=?)")
        .params(revisionId, actorId)
        .query(Boolean.class)
        .single()) return false;
    var stored =
        jdbc.sql(
                """
select n.id,a.item_id,n.componente_id,n.tipo_defeito_id,n.criticidade,n.descricao
from nao_conformidade_revisao link join nao_conformidade n on n.id=link.nao_conformidade_id
join resposta_ordem_servico a on a.id=link.resposta_id where a.revisao_id=?
""")
            .param(revisionId)
            .query(
                (row, index) ->
                    new Finding(
                        row.getObject(1, UUID.class),
                        row.getObject(2, UUID.class),
                        row.getObject(3, UUID.class),
                        row.getObject(4, UUID.class),
                        row.getString(5),
                        row.getString(6)))
            .list();
    return stored.size() == findings.size()
        && new HashSet<>(stored).equals(new HashSet<>(findings));
  }

  @Override
  public void confirm(UUID revisionId, UUID actorId, String hash, String intention) {
    jdbc.sql(
            """
insert into confirmacao_manifesto(id,revisao_id,signatario_id,hash_conteudo,intencao,recebida_em)
values(?,?,?,?,?,now()) on conflict(revisao_id,signatario_id) do nothing
""")
        .params(UUID.randomUUID(), revisionId, actorId, hash, intention)
        .update();
  }
}
