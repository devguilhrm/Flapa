package com.asagitech.management.checklists.adapters.out.persistence;

import com.asagitech.management.checklists.application.ChecklistPublication.Checklist;
import com.asagitech.management.checklists.application.ChecklistRepository;
import com.asagitech.management.checklists.domain.ChecklistVersion;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcChecklistRepository implements ChecklistRepository {
  private final JdbcClient jdbc;

  public JdbcChecklistRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  private String name(String value) {
    if (value == null || value.isBlank() || value.length() > 120)
      throw new IllegalArgumentException("Informe um nome de até 120 caracteres.");
    return value.strip();
  }

  public void store(Checklist checklist, ChecklistVersion version, UUID author, java.time.Instant instant) {
    String fingerprint =
        version.publicationFingerprint(
            checklist.modelId(), checklist.categoryId(), checklist.name());
    jdbc.sql("insert into modelo_checklist values(?,?,?) on conflict(id) do nothing")
        .params(checklist.modelId(), name(checklist.name()), checklist.categoryId())
        .update();
    var model =
        jdbc.sql("select nome,categoria_id from modelo_checklist where id=? for update")
            .param(checklist.modelId())
            .query()
            .singleRow();
    if (!name(checklist.name()).equals(model.get("nome"))
        || !checklist.categoryId().equals(model.get("categoria_id")))
      throw new com.asagitech.management.platform.api.BusinessException(
          com.asagitech.management.platform.api.BusinessException.Kind.CONFLICT,
          "CHECKLIST_MODEL_CONFLICT",
          "Modelo de checklist incompatível.");
    var previous =
        jdbc.sql("select comando_publicacao from versao_checklist where id=?")
            .param(checklist.versionId())
            .query()
            .listOfRows();
    if (!previous.isEmpty()) {
      if (!fingerprint.equals(previous.getFirst().get("comando_publicacao")))
        throw new com.asagitech.management.platform.api.BusinessException(
            com.asagitech.management.platform.api.BusinessException.Kind.CONFLICT,
            "IDEMPOTENCY_CONFLICT",
            "Versão já usada por outro conteúdo.");
      return;
    }
    // O replay preserva a regra da versão publicada antes da exigência atual.
    version.requireObservationsForNewPublication();
    jdbc.sql(
            "insert into versao_checklist(id,modelo_checklist_id,numero,situacao) select"
                + " ?,?,coalesce(max(numero),0)+1,'DRAFT' from versao_checklist where"
                + " modelo_checklist_id=?")
        .params(checklist.versionId(), checklist.modelId(), checklist.modelId())
        .update();
    jdbc.sql("update versao_checklist set comando_publicacao=? where id=?")
        .params(fingerprint, checklist.versionId())
        .update();
    int groupOrder = 0;
    for (var group : version.groups()) {
      jdbc.sql("insert into grupo_checklist values(?,?,?,?)")
          .params(group.id(), checklist.versionId(), name(group.title()), ++groupOrder)
          .update();
      int itemOrder = 0;
      for (var item : group.items()) {
        jdbc.sql("""
                insert into item_checklist(id,grupo_id,codigo,descricao,ordem,obrigatorio,
                  permite_nao_aplicavel,exige_observacao_nao_conformidade,exige_evidencia_nao_conformidade,instrucao)
                values(?,?,?,?,?,?,?,?,?,?)
                """)
            .params(
                item.id(),
                group.id(),
                name(item.code()),
                name(item.description()),
                ++itemOrder,
                item.required(),
                item.allowsNotApplicable(),
                item.observationRequired(),
                item.evidenceRequired(),
                item.instruction())
            .update();
      }
    }
    jdbc.sql(
            "update versao_checklist set situacao='ARCHIVED' where modelo_checklist_id=? and"
                + " situacao='PUBLISHED'")
        .param(checklist.modelId())
        .update();
    jdbc.sql("update versao_checklist set situacao='PUBLISHED' where id=?")
        .param(checklist.versionId())
        .update();
    jdbc.sql("insert into publicacao_checklist(versao_id,autor_id,publicada_em) values (?,?,?)")
        .params(checklist.versionId(), author, java.sql.Timestamp.from(instant)).update();
    return;
  }
}
