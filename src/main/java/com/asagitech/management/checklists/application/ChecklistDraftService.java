package com.asagitech.management.checklists.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.*;
import java.time.Clock;
import java.util.*;
import static com.asagitech.management.platform.api.BusinessException.Kind.*;

public class ChecklistDraftService {
  private final ChecklistDraftRepository drafts;
  private final AccessPolicy access;
  private final TransactionRunner transactions;
  private final Clock clock;
  public ChecklistDraftService(ChecklistDraftRepository drafts, AccessPolicy access, TransactionRunner transactions, Clock clock) {
    this.drafts = drafts; this.access = access; this.transactions = transactions; this.clock = clock;
  }
  public ChecklistDraft save(String subject, UUID id, long expectedVersion, ChecklistPublication.Checklist definition) {
    UUID author = access.actor(subject);
    if (expectedVersion < 0 || expectedVersion == Long.MAX_VALUE || definition == null
        || definition.modelId() == null || definition.versionId() == null || definition.name() == null
        || definition.name().length() > 120 || definition.groups() == null || definition.groups().size() > 100)
      throw new IllegalArgumentException("Verifique a definição e a versão do rascunho.");
    for (var group : definition.groups()) {
      if (group == null || group.id() == null || group.title() == null || group.title().length() > 120
          || group.items() == null || group.items().size() > 500)
        throw new IllegalArgumentException("Grupo inválido no rascunho.");
      for (var item : group.items())
        if (item == null || item.id() == null || item.code() == null || item.code().length() > 40
            || item.description() == null || item.description().length() > 120)
          throw new IllegalArgumentException("Pergunta inválida no rascunho.");
    }
    return transactions.execute(() -> {
      drafts.lock(id, author);
      var receipt = drafts.version(id, expectedVersion + 1);
      if (receipt.isPresent()) {
        if (!receipt.get().definition().equals(definition))
          throw new BusinessException(CONFLICT, "IDEMPOTENCY_CONFLICT", "A versão-base já recebeu outro conteúdo.");
        return receipt.get();
      }
      var current = drafts.current(id, author);
      if (current.map(ChecklistDraft::version).orElse(0L) != expectedVersion)
        throw new BusinessException(CONFLICT, "VERSION_CONFLICT", "O rascunho foi alterado em outra sessão.");
      if (drafts.published(definition.versionId()) || current.map(value -> drafts.published(value.definition().versionId())).orElse(false))
        throw new BusinessException(CONFLICT, "CHECKLIST_PUBLISHED", "A definição já foi publicada. Prepare uma nova versão.");
      var result = new ChecklistDraft(id, expectedVersion + 1, definition, clock.instant());
      drafts.append(result);
      return result;
    });
  }
  public ChecklistDraft get(String subject, UUID id) {
    return drafts.current(id, access.actor(subject)).orElseThrow(() ->
        new BusinessException(NOT_FOUND, "DRAFT_NOT_FOUND", "Rascunho não encontrado."));
  }
  public List<ChecklistDraft> list(String subject, int limit, int offset) {
    if (limit < 1 || limit > 100 || offset < 0) throw new IllegalArgumentException("Paginação inválida.");
    return drafts.list(access.actor(subject), limit, offset);
  }
}
