package com.asagitech.management.serviceorders.application;

import com.asagitech.management.serviceorders.domain.ServiceOrder;
import java.time.Instant;
import java.util.UUID;

public record OrderDetails(
    UUID id,
    UUID equipmentId,
    UUID workFrontId,
    UUID createdBy,
    Instant openedAt,
    ServiceOrder.Status status,
    long version,
    String cancellationReason,
    Instant cancelledAt) {
  public ServiceOrder toDomain() {
    return new ServiceOrder(
        id, equipmentId, workFrontId, openedAt, status, version, cancellationReason, cancelledAt);
  }
}
