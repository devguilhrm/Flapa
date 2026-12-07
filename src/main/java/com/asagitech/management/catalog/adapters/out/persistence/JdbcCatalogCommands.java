package com.asagitech.management.catalog.adapters.out.persistence;

import com.asagitech.management.catalog.api.CatalogCommands;
import com.asagitech.management.platform.api.TransactionRunner;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcCatalogCommands implements CatalogCommands {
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
  public void createEquipment(Equipment equipment) {
    transactions.execute(() -> {
      jdbc.sql("insert into equipamento values(?,?,?,true)")
          .params(equipment.id(), equipment.modelId(), name(equipment.fleetNumber()))
          .update();
      jdbc.sql("insert into lotacao_equipamento values(?,?,?,now(),null)")
          .params(UUID.randomUUID(), equipment.id(), equipment.workFrontId())
          .update();
      return null;
    });
  }

  @Override
  public void publishChecklist(Checklist checklist) {
    if (checklist.groups() == null
        || checklist.groups().isEmpty()
        || checklist.groups().size() > 100) {
      throw new IllegalArgumentException("Informe grupos do checklist.");
    }
    transactions.execute(() -> {
      jdbc.sql("insert into modelo_checklist values(?,?,?)")
          .params(checklist.modelId(), name(checklist.name()), checklist.categoryId())
          .update();
      jdbc.sql("insert into versao_checklist values(?,?,1,'DRAFT')")
          .params(checklist.versionId(), checklist.modelId())
          .update();
      int groupOrder = 0;
      for (var group : checklist.groups()) {
        if (group == null
            || group.items() == null
            || group.items().isEmpty()
            || group.items().size() > 500) {
          throw new IllegalArgumentException("Cada grupo precisa de itens.");
        }
        jdbc.sql("insert into grupo_checklist values(?,?,?,?)")
            .params(group.id(), checklist.versionId(), name(group.title()), ++groupOrder)
            .update();
        int itemOrder = 0;
        for (var item : group.items()) {
          if (item == null) throw new IllegalArgumentException("Item obrigatório.");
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
      jdbc.sql("update versao_checklist set situacao='PUBLISHED' where id=?")
          .param(checklist.versionId())
          .update();
      return null;
    });
  }
}
