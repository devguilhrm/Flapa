package com.asagitech.management.serviceorders.domain;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.platform.api.BusinessException;
import com.asagitech.management.platform.api.InvalidTransitionException;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public final class ServiceOrder {

  public enum Status {
    OPEN,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED,
  }

  private final UUID id;
  private final UUID equipmentId;
  private final Instant openedAt;
  private final UUID workFrontId;
  private long version;
  private Status status = Status.OPEN;
  private String cancellationReason;
  private Instant cancelledAt;
  private UUID responsibleId;
  private Instant startedAt;
  private Instant completedAt;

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
    this(
        id,
        equipmentId,
        workFrontId,
        openedAt,
        status,
        version,
        cancellationReason,
        cancelledAt,
        null,
        null,
        null);
  }

  public ServiceOrder(
      UUID id,
      UUID equipmentId,
      UUID workFrontId,
      Instant openedAt,
      Status status,
      long version,
      String cancellationReason,
      Instant cancelledAt,
      UUID responsibleId,
      Instant startedAt,
      Instant completedAt) {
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
    this.responsibleId = responsibleId;
    this.startedAt = startedAt;
    this.completedAt = completedAt;
    if ((startedAt == null) != (responsibleId == null)
        || (startedAt != null && startedAt.isBefore(openedAt))
        || ((status == Status.IN_PROGRESS || status == Status.COMPLETED) && startedAt == null)
        || (status == Status.COMPLETED) != (completedAt != null)
        || (completedAt != null && completedAt.isBefore(startedAt)))
      throw new IllegalArgumentException("Execução persistida inconsistente.");
  }

  public void start(long expectedVersion, UUID actor, Instant instant) {
    requireVersion(expectedVersion);
    if (status != Status.OPEN)
      throw new InvalidTransitionException("A inspeção não está em aberto.");
    if (instant.isBefore(openedAt))
      throw new IllegalArgumentException("Início anterior à abertura.");
    responsibleId = Objects.requireNonNull(actor);
    startedAt = instant;
    status = Status.IN_PROGRESS;
    version++;
  }

  public void complete(long expectedVersion, UUID actor, Instant instant, boolean confirmed) {
    requireVersion(expectedVersion);
    if (status != Status.IN_PROGRESS || !Objects.equals(responsibleId, actor))
      throw new BusinessException(
          CONFLICT,
          "EXECUTOR_CONFLICT",
          "Somente o responsável pela execução pode concluir a inspeção em andamento.");
    if (!confirmed)
      throw new BusinessException(
          INVALID,
          "REVISION_NOT_CONFIRMED",
          "Sele e confirme a revisão corrente antes de concluir.");
    if (instant.isBefore(startedAt))
      throw new IllegalArgumentException("Conclusão anterior ao início.");
    completedAt = instant;
    status = Status.COMPLETED;
    version++;
  }

  private void requireVersion(long expectedVersion) {
    if (version != expectedVersion)
      throw new BusinessException(
          CONFLICT, "VERSION_CONFLICT", "A inspeção foi alterada. Recarregue os dados.");
  }

  public UUID responsibleId() {
    return responsibleId;
  }

  public Instant startedAt() {
    return startedAt;
  }

  public Instant completedAt() {
    return completedAt;
  }

  public void cancel(long expectedVersion, String reason, Instant instant) {
    if (version != expectedVersion || status == Status.CANCELLED || status == Status.COMPLETED)
      throw new BusinessException(
          CONFLICT, "VERSION_CONFLICT", "A ordem foi alterada. Recarregue os dados.");
    cancel(reason, instant);
  }

  public void cancel(String reason, Instant cancelledAt) {
    if (status == Status.CANCELLED || status == Status.COMPLETED) {
      throw new InvalidTransitionException("A ordem de serviço já foi cancelada.");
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
