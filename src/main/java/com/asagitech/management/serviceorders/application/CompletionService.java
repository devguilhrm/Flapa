package com.asagitech.management.serviceorders.application;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.*;
import com.asagitech.management.serviceorders.domain.ChecklistCompletion.Condition;
import java.util.*;

public class CompletionService {
  private final RevisionRepository repository;
  private final RevisionService revisions;
  private final CompletionRepository completion;
  private final AccessPolicy access;
  private final TransactionRunner transactions;

  public CompletionService(
      RevisionRepository repository,
      RevisionService revisions,
      CompletionRepository completion,
      AccessPolicy access,
      TransactionRunner transactions) {
    this.repository = repository;
    this.revisions = revisions;
    this.completion = completion;
    this.access = access;
    this.transactions = transactions;
  }

  public RevisionDetails seal(
      String subject, UUID id, long version, List<CompletionRepository.Finding> findings) {
    return transactions.execute(() -> {
      repository.lock(id);
      var revision = revisions.get(subject, id);
      if (!revision.status().equals("DRAFT") || revision.version() != version) {
        throw new BusinessException(CONFLICT, "VERSION_CONFLICT", "Revisão alterada ou selada.");
      }
      if (!revisions.pending(subject, id).isEmpty())
        throw new BusinessException(INVALID, "PENDING_ITEMS", "Existem itens pendentes.");
      var nonconforming = new HashSet<UUID>();
      revision.responses().stream()
          .filter(r -> r.condition() == Condition.NONCONFORMING)
          .forEach(r -> nonconforming.add(r.itemId()));
      var classified = new HashSet<UUID>();
      var ids = new HashSet<UUID>();
      for (var finding : findings) {
        if (finding == null
            || finding.id() == null
            || !ids.add(finding.id())
            || !nonconforming.contains(finding.itemId())
            || finding.componentId() == null
            || finding.defectTypeId() == null
            || finding.severity() == null
            || !Set.of("LOW", "MEDIUM", "HIGH", "CRITICAL").contains(finding.severity())
            || finding.description() == null
            || finding.description().isBlank()) {
          throw new BusinessException(
              INVALID, "INVALID_FINDING", "Classifique as não conformidades com dados válidos.");
        }
        classified.add(finding.itemId());
      }
      if (!classified.containsAll(nonconforming))
        throw new BusinessException(
            INVALID, "FINDING_REQUIRED", "Classifique cada resposta não conforme.");
      completion.seal(id, access.actor(subject), findings);
      return revisions.get(subject, id);
    });
  }

  public RevisionDetails confirm(String subject, UUID id, String hash, String intention) {
    return transactions.execute(() -> {
      var revision = revisions.get(subject, id);
      if (!revision.status().equals("SEALED") || !Objects.equals(revision.hash(), hash)) {
        throw new BusinessException(
            CONFLICT, "HASH_MISMATCH", "Confirmação não corresponde ao conteúdo selado.");
      }
      if (intention == null || intention.isBlank())
        throw new BusinessException(INVALID, "INTENTION_REQUIRED", "Informe sua concordância.");
      completion.confirm(id, access.actor(subject), hash, intention.strip());
      return revision;
    });
  }
}
