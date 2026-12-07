package com.asagitech.management.catalog.adapters.out.persistence;

import com.asagitech.management.catalog.api.CatalogCommands;
import com.asagitech.management.catalog.domain.ChecklistVersion;
import com.asagitech.management.platform.api.TransactionRunner;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcCatalogCommands
    implements CatalogCommands, com.asagitech.management.catalog.application.ChecklistRepository {
  private final JdbcClient jdbc;
  private final TransactionRunner transactions;

  public JdbcCatalogCommands(JdbcClient jdbc, TransactionRunner transactions) {
    this.jdbc = jdbc;
    this.transactions = transactions;
  }

  private String name(String value) {
    if (value == null || value.isBlank() || value.length() > 120)
      throw new IllegalArgumentException("Informe um nome de até 120 caracteres.");
    return value.strip();
  }

  @Override
  public void createUser(User user) {
    jdbc.sql("insert into usuario values(?,?,?,true)")
        .params(user.id(), name(user.subject()), name(user.name()))
        .update();
  }

  @Override
  public void createWorkFront(WorkFront front) {
    jdbc.sql("insert into frente_trabalho values(?,?,?)")
        .params(front.id(), name(front.code()), name(front.name()))
        .update();
  }

  @Override
  public void grantWorkFront(UUID userId, UUID frontId) {
    jdbc.sql("insert into usuario_frente values(?,?) on conflict do nothing")
        .params(userId, frontId)
        .update();
  }

  @Override
  public void createManufacturer(NamedEntity manufacturer) {
    jdbc.sql("insert into fabricante values(?,?)")
        .params(manufacturer.id(), name(manufacturer.name()))
        .update();
  }

  @Override
  public void createCategory(NamedEntity category) {
    jdbc.sql("insert into categoria_equipamento values(?,?)")
        .params(category.id(), name(category.name()))
        .update();
  }

  @Override
  public void createComponent(NamedEntity component) {
    jdbc.sql("insert into componente values(?,?)")
        .params(component.id(), name(component.name()))
        .update();
  }

  @Override
  public void createDefectType(NamedEntity defectType) {
    jdbc.sql("insert into tipo_defeito values(?,?)")
        .params(defectType.id(), name(defectType.name()))
        .update();
  }

  @Override
  public void createModel(Model model) {
    jdbc.sql("insert into modelo_equipamento values(?,?,?,?)")
        .params(model.id(), model.manufacturerId(), model.categoryId(), name(model.name()))
        .update();
  }

  @Override
  public void store(Checklist checklist, ChecklistVersion version) {
    String fingerprint =
        version.publicationFingerprint(
            checklist.modelId(), checklist.categoryId(), checklist.name());
    transactions.execute(
        () -> {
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
            return null;
          }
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
              jdbc.sql("insert into item_checklist values(?,?,?,?,?,?,?,?,?)")
                  .params(
                      item.id(),
                      group.id(),
                      name(item.code()),
                      name(item.description()),
                      ++itemOrder,
                      item.required(),
                      item.allowsNotApplicable(),
                      item.observationRequired(),
                      item.evidenceRequired())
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
          return null;
        });
  }
}
