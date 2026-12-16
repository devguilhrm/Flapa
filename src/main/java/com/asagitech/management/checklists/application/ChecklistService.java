package com.asagitech.management.checklists.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.checklists.application.ChecklistPublication.Checklist;
import com.asagitech.management.checklists.domain.ChecklistVersion;
import com.asagitech.management.platform.api.TransactionRunner;
import java.util.Objects;

/** Publica conteúdo validado integralmente antes de iniciar a escrita. */
public class ChecklistService {
  private final ChecklistRepository repository;
  private final TransactionRunner transactions;
  private final AccessPolicy access;
  private final java.time.Clock clock;

  public ChecklistService(
      ChecklistRepository repository, TransactionRunner transactions, AccessPolicy access, java.time.Clock clock) {
    this.repository = repository;
    this.transactions = transactions;
    this.access = access;
    this.clock = clock;
  }

  public void publish(String subject, Checklist checklist) {
    var author = access.actor(subject);
    if (checklist == null || checklist.modelId() == null || checklist.versionId() == null
        || checklist.categoryId() == null || checklist.name() == null
        || checklist.name().isBlank() || checklist.name().length() > 120)
      throw new IllegalArgumentException("Informe modelo, versão, categoria e nome do checklist.");
    if (checklist.groups() == null
        || checklist.groups().isEmpty()
        || checklist.groups().size() > 100)
      throw new IllegalArgumentException("Informe grupos do checklist.");
    var version = new ChecklistVersion(checklist.versionId());
    for (var group : checklist.groups()) {
      if (group == null
          || group.items() == null
          || group.items().stream().anyMatch(Objects::isNull))
        throw new IllegalArgumentException("Cada grupo precisa de itens válidos.");
      version.addGroup(
          new ChecklistVersion.Group(
              group.id(),
              group.title(),
              group.items().stream()
                  .map(
                      item ->
                          new ChecklistVersion.Item(
                              item.id(),
                              item.code(),
                              item.description(),
                              item.required(),
                              item.allowsNotApplicable(),
                              item.observationRequired(),
                              item.evidenceRequired(),
                              item.instruction()))
                  .toList()));
    }
    version.publish();
    transactions.execute(
        () -> {
          repository.store(checklist, version, author, clock.instant());
          return null;
        });
  }
}
