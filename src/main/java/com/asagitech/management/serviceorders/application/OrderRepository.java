package com.asagitech.management.serviceorders.application;

import com.asagitech.management.serviceorders.domain.ServiceOrder;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface OrderRepository {
  java.util.Map<String, Object> history(UUID id);

  UUID lockEquipmentWorkFront(UUID equipmentId);

  Optional<OrderDetails> find(UUID id);

  OrderPage search(
      UUID front,
      UUID equipmentId,
      ServiceOrder.Status status,
      Instant from,
      Instant to,
      UUID owner,
      String query,
      boolean latestFirst,
      int limit,
      int offset);

  void insert(OrderDetails order);

  boolean cancel(ServiceOrder order, long expectedVersion);

  OrderDetails lock(UUID id);

  boolean confirmedLatestRevision(UUID id, UUID actor);

  void saveExecution(ServiceOrder order, long expectedVersion);

  void recordEvent(UUID orderId, UUID actorId, long version, String type, Instant occurredAt);
}
