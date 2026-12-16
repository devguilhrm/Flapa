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
    Instant cancelledAt,
    UUID responsibleId,
    Instant startedAt,
    Instant completedAt,
    Context context) {
  public record Context(
      String fleetNumber,
      String equipmentName,
      String manufacturerName,
      String categoryName,
      String workFrontName,
      String authorName,
      String responsibleName,
      UUID revisionId,
      Integer revisionNumber,
      String revisionStatus,
      Long revisionVersion,
      String checklistName,
      UUID checklistVersionId,
      int progress) {}

  public OrderDetails(
      UUID id,
      UUID equipmentId,
      UUID workFrontId,
      UUID createdBy,
      Instant openedAt,
      ServiceOrder.Status status,
      long version,
      String cancellationReason,
      Instant cancelledAt) {
    this(
        id,
        equipmentId,
        workFrontId,
        createdBy,
        openedAt,
        status,
        version,
        cancellationReason,
        cancelledAt,
        null,
        null,
        null,
        null);
  }

  public ServiceOrder toDomain() {
    return new ServiceOrder(
        id,
        equipmentId,
        workFrontId,
        openedAt,
        status,
        version,
        cancellationReason,
        cancelledAt,
        responsibleId,
        startedAt,
        completedAt);
  }
}
