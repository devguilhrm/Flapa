package com.asagitech.management.serviceorders.domain;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public final class ServiceOrder {
  public enum Status {
    OPEN,
    CANCELLED
  }

  private final UUID id;
  private final UUID equipmentId;
  private final Instant openedAt;
  private Status status = Status.OPEN;
  private String cancellationReason;
  private Instant cancelledAt;

  public ServiceOrder(UUID id, UUID equipmentId, Instant openedAt) {
    this.id = Objects.requireNonNull(id);
    this.equipmentId = Objects.requireNonNull(equipmentId);
    this.openedAt = Objects.requireNonNull(openedAt);
  }

  public void cancel(String reason, Instant cancelledAt) {
    if (status != Status.OPEN) {
      throw new com.asagitech.management.platform.api.InvalidTransitionException(
          "A ordem de serviço já foi cancelada.");
    }
    if (reason == null || reason.isBlank()) {
      throw new IllegalArgumentException("Informe o motivo do cancelamento.");
    }
    if (cancelledAt == null || cancelledAt.isBefore(openedAt)) {
      throw new IllegalArgumentException("Cancelamento deve ocorrer a partir da abertura.");
    }
    this.cancellationReason = reason.strip();
    this.cancelledAt = cancelledAt;
    this.status = Status.CANCELLED;
  }

  public UUID id() {
    return id;
  }

  public UUID equipmentId() {
    return equipmentId;
  }

  public Instant openedAt() {
    return openedAt;
  }

  public Status status() {
    return status;
  }

  public String cancellationReason() {
    return cancellationReason;
  }

  public Instant cancelledAt() {
    return cancelledAt;
  }
}
