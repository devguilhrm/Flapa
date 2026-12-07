package com.asagitech.management.serviceorders.adapters.out.persistence;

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
  private final com.asagitech.management.platform.api.EventOutbox outbox;

  public JdbcCompletionRepository(
      JdbcClient jdbc, com.asagitech.management.platform.api.EventOutbox outbox) {
    this.jdbc = jdbc;
    this.outbox = outbox;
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
        .query((row, index) -> {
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
        .query((row, index) -> {
          fields.add("answer");
          for (int column = 1; column <= 4; column++) fields.add(row.getString(column));
          return row.getString(1);
        })
        .list();
    jdbc.sql(
            """
            select e.id,e.sha256 from evidencia_resposta e join resposta_ordem_servico r on r.id=e.resposta_id
            where r.revisao_id=? order by e.id
            """)
        .param(revisionId)
        .query((row, index) -> {
          fields.add("evidence");
          fields.add(row.getString(1));
          fields.add(row.getString(2));
          return row.getString(1);
        })
        .list();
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
      boolean exists =
          jdbc.sql("select exists(select 1 from nao_conformidade where id=?)")
              .param(finding.id())
              .query(Boolean.class)
              .single();
      if (exists) {
        boolean matches =
            jdbc.sql(
                    """
                    select exists(select 1 from nao_conformidade n
                    join resposta_ordem_servico original on original.id=n.resposta_origem_id
                    join revisao_ordem_servico source on source.id=original.revisao_id
                    join revisao_ordem_servico target on target.ordem_servico_id=source.ordem_servico_id
                    where target.id=? and target.revisao_origem_id is not null and n.id=? and original.item_id=?
                    and n.componente_id=? and n.tipo_defeito_id=? and n.criticidade=? and n.descricao=?)
                    """)
                .params(
                    revisionId,
                    finding.id(),
                    finding.itemId(),
                    finding.componentId(),
                    finding.defectTypeId(),
                    finding.severity(),
                    finding.description())
                .query(Boolean.class)
                .single();
        if (!matches)
          throw new com.asagitech.management.platform.api.BusinessException(
              com.asagitech.management.platform.api.BusinessException.Kind.CONFLICT,
              "FINDING_CONFLICT",
              "Não conformidade pertence a outro contexto ou classificação.");
      } else {
        jdbc.sql(
                """
                insert into nao_conformidade(id,resposta_origem_id,componente_id,tipo_defeito_id,descricao,criticidade,situacao,aberta_em,versao)
                select ?,id,?,?,?,?,'OPEN',now(),1 from resposta_ordem_servico where revisao_id=? and item_id=?
                """)
            .params(
                finding.id(),
                finding.componentId(),
                finding.defectTypeId(),
                finding.description(),
                finding.severity(),
                revisionId,
                finding.itemId())
            .update();
        jdbc.sql("insert into historico_nao_conformidade values(?,?,?,'OPENED',?,now())")
            .params(UUID.randomUUID(), finding.id(), actorId, finding.description())
            .update();
      }
      jdbc.sql(
              "insert into nao_conformidade_revisao select ?,id from resposta_ordem_servico where"
                  + " revisao_id=? and item_id=?")
          .params(finding.id(), revisionId, finding.itemId())
          .update();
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
