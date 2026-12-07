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
  private final UUID workFrontId;
  private long version;
  private Status status = Status.OPEN;
  private String cancellationReason;
  private Instant cancelledAt;

  public ServiceOrder(UUID id, UUID equipmentId, Instant openedAt) {
    this(id, equipmentId, null, openedAt, Status.OPEN, 1, null, null);
  }

  /** Reconstitui também o estado histórico; carregar uma ordem não equivale a reabri-la. */
  public ServiceOrder(
      UUID id,
      UUID equipmentId,
      UUID workFrontId,
      Instant openedAt,
      Status status,
      long version,
      String cancellationReason,
      Instant cancelledAt) {
    this.id = Objects.requireNonNull(id);
    this.equipmentId = Objects.requireNonNull(equipmentId);
    this.openedAt = Objects.requireNonNull(openedAt);
    this.workFrontId = workFrontId;
    this.status = Objects.requireNonNull(status);
    if (version < 1) throw new IllegalArgumentException("Versão inválida.");
    if (status == Status.CANCELLED
        && (cancellationReason == null
            || cancellationReason.isBlank()
            || cancelledAt == null
            || cancelledAt.isBefore(openedAt)))
      throw new IllegalArgumentException(
          "Cancelamento persistido exige motivo e instante válidos.");
    if (status == Status.OPEN && (cancellationReason != null || cancelledAt != null))
      throw new IllegalArgumentException("Ordem aberta não pode conter cancelamento.");
    this.version = version;
    this.cancellationReason = cancellationReason;
    this.cancelledAt = cancelledAt;
  }

  public void cancel(long expectedVersion, String reason, Instant instant) {
    if (version != expectedVersion || status != Status.OPEN)
      throw new com.asagitech.management.platform.api.BusinessException(
          com.asagitech.management.platform.api.BusinessException.Kind.CONFLICT,
          "VERSION_CONFLICT",
          "A ordem foi alterada. Recarregue os dados.");
    cancel(reason, instant);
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
    this.version++;
  }

  public UUID workFrontId() {
    return workFrontId;
  }

  public long version() {
    return version;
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
