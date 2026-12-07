package com.asagitech.management.serviceorders.application;

import com.asagitech.management.serviceorders.domain.ServiceOrder;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OrderRepository {
  java.util.Map<String, Object> history(UUID id);

  UUID lockEquipmentWorkFront(UUID equipmentId);

  Optional<OrderDetails> find(UUID id);

  List<OrderDetails> list(UUID workFrontId, int limit, int offset);

  void insert(OrderDetails order);

  boolean cancel(ServiceOrder order, long expectedVersion);

  void recordEvent(UUID orderId, UUID actorId, long version, String type, Instant occurredAt);
}
