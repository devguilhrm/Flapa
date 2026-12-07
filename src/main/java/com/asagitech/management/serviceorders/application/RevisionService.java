package com.asagitech.management.serviceorders.application;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.BusinessException;
import com.asagitech.management.platform.api.TransactionRunner;
import com.asagitech.management.serviceorders.domain.ChecklistCompletion;
import java.util.*;

public class RevisionService {
  private final RevisionRepository revisions;
  private final OrderService orders;
  private final AccessPolicy access;
  private final TransactionRunner transactions;

  public RevisionService(
      RevisionRepository revisions,
      OrderService orders,
      AccessPolicy access,
      TransactionRunner transactions) {
    this.revisions = revisions;
    this.orders = orders;
    this.access = access;
    this.transactions = transactions;
  }

  public RevisionDetails create(String subject, UUID orderId, UUID id, UUID checklistVersionId) {
    return transactions.execute(() -> {
      orders.get(subject, orderId);
      return revisions.create(orderId, id, checklistVersionId, access.actor(subject));
    });
  }

  public RevisionDetails rectify(String subject, UUID sourceId, UUID id, String reason) {
    if (reason == null || reason.isBlank() || reason.length() > 4000)
      throw new IllegalArgumentException("Informe o motivo da retificação.");
    return transactions.execute(() -> {
      get(subject, sourceId);
      return revisions.rectify(sourceId, id, access.actor(subject), reason.strip());
    });
  }

  public RevisionDetails get(String subject, UUID id) {
    RevisionDetails revision = revisions.get(id);
    orders.get(subject, revision.orderId());
    return revision;
  }

  public RevisionDetails save(
      String subject, UUID id, long expectedVersion, List<RevisionDetails.Response> responses) {
    return transactions.execute(() -> {
      revisions.lock(id);
      RevisionDetails revision = get(subject, id);
      if (!revision.status().equals("DRAFT") || revision.version() != expectedVersion) {
        throw new BusinessException(CONFLICT, "VERSION_CONFLICT", "Revisão alterada ou selada.");
      }
      var rules = new HashMap<UUID, ChecklistCompletion.Item>();
      revisions.items(id).forEach(item -> rules.put(item.id(), item));
      var seen = new HashSet<UUID>();
      for (var response : responses) {
        if (response.observation() != null && response.observation().length() > 4000)
          throw new IllegalArgumentException("Observação excede 4000 caracteres.");
        var rule = rules.get(response.itemId());
        if (rule == null || !seen.add(response.itemId()) || response.condition() == null) {
          throw new BusinessException(
              INVALID, "INVALID_ITEM", "Item inválido ou repetido no lote.");
        }
        if (response.condition() == ChecklistCompletion.Condition.NOT_APPLICABLE
            && !rule.allowsNotApplicable()) {
          throw new BusinessException(
              INVALID, "NOT_APPLICABLE_FORBIDDEN", "O item exige avaliação.");
        }
      }
      revisions.saveAnswers(id, responses);
      revisions.incrementVersion(id);
      return get(subject, id);
    });
  }

  public Map<String, Object> content(String subject, UUID id) {
    get(subject, id);
    return revisions.content(id);
  }

  public Map<UUID, List<String>> pending(String subject, UUID id) {
    get(subject, id);
    var answers = revisions.answers(id);
    var pending = new LinkedHashMap<UUID, List<String>>();
    for (var item : revisions.items(id)) {
      var missing = ChecklistCompletion.pending(item, answers.get(item.id()));
      if (!missing.isEmpty()) pending.put(item.id(), missing);
    }
    return pending;
  }
}
