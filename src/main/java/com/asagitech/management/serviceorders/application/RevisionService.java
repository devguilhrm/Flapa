package com.asagitech.management.serviceorders.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.TransactionRunner;
import com.asagitech.management.serviceorders.domain.ChecklistCompletion;
import com.asagitech.management.serviceorders.domain.Revision;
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
    return transactions.execute(
        () -> {
          orders.get(subject, orderId);
          return revisions.create(orderId, id, checklistVersionId, access.actor(subject));
        });
  }

  public RevisionDetails rectify(String subject, UUID sourceId, UUID id, String reason) {
    if (reason == null || reason.isBlank() || reason.length() > 4000)
      throw new IllegalArgumentException("Informe o motivo da retificação.");
    return transactions.execute(
        () -> {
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
    return transactions.execute(
        () -> {
          revisions.lock(id);
          RevisionDetails revision = get(subject, id);
          revision
              .toDomain()
              .validateAnswers(
                  expectedVersion,
                  revisions.items(id),
                  responses.stream()
                      .map(r -> new Revision.Response(r.itemId(), r.condition(), r.observation()))
                      .toList());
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
