package com.asagitech.management.serviceorders.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.*;
import com.asagitech.management.serviceorders.domain.ServiceOrder;
import java.util.UUID;

public class InspectionStartService {
  private final OrderService orders;
  private final RevisionService revisions;
  private final AccessPolicy access;
  private final TransactionRunner transactions;

  public InspectionStartService(OrderService orders, RevisionService revisions,
      AccessPolicy access, TransactionRunner transactions) {
    this.orders = orders;
    this.revisions = revisions;
    this.access = access;
    this.transactions = transactions;
  }

  public record Receipt(UUID orderId, UUID revisionId) {}

  public Receipt start(String subject, UUID id, UUID revisionId, UUID equipmentId, UUID checklistVersionId) {
    return transactions.execute(() -> {
      OrderDetails order;
      try {
        order = orders.get(subject, id);
      } catch (BusinessException missing) {
        if (missing.kind() != BusinessException.Kind.NOT_FOUND) throw missing;
        order = orders.create(subject, id, equipmentId);
      }
      if (!order.equipmentId().equals(equipmentId) || !order.createdBy().equals(access.actor(subject)))
        throw new BusinessException(BusinessException.Kind.CONFLICT, "IDEMPOTENCY_CONFLICT", "Identidade já utilizada por outra abertura.");
      var revision = revisions.create(subject, id, revisionId, checklistVersionId);
      if (order.status() == ServiceOrder.Status.OPEN) orders.start(subject, id, 1);
      return new Receipt(id, revision.id());
    });
  }
}
