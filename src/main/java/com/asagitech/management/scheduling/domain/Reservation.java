package com.asagitech.management.scheduling.domain;

import com.asagitech.management.platform.api.BusinessException;
import java.time.Instant;
import java.util.UUID;

/** Reserva identificada por UUID; o banco arbitra sobreposição entre agregados. */
public record Reservation(
    UUID id,
    UUID equipmentId,
    UUID workFrontId,
    Instant startsAt,
    Instant endsAt,
    String status,
    long version) {
  public Reservation {
    if (startsAt == null || endsAt == null || !startsAt.isBefore(endsAt))
      throw new IllegalArgumentException("Fim deve ser posterior ao início.");
  }

  public void requireVersion(long expectedVersion) {
    if (version != expectedVersion)
      throw new BusinessException(
          BusinessException.Kind.CONFLICT, "VERSION_CONFLICT", "Reserva alterada.");
  }

  public Reservation fulfill() {
    requireOpen();
    return new Reservation(
        id, equipmentId, workFrontId, startsAt, endsAt, "FULFILLED", version + 1);
  }

  public Reservation cancel(String reason) {
    if (reason == null || reason.isBlank()) throw new IllegalArgumentException("Informe o motivo.");
    requireOpen();
    return new Reservation(
        id, equipmentId, workFrontId, startsAt, endsAt, "CANCELLED", version + 1);
  }

  public Reservation reschedule(UUID equipment, Instant start, Instant end) {
    requireOpen();
    return new Reservation(id, equipment, workFrontId, start, end, status, version + 1);
  }

  public Reservation restore() {
    if (!status.equals("CANCELLED"))
      throw new BusinessException(
          BusinessException.Kind.CONFLICT,
          "SCHEDULE_NOT_CANCELLED",
          "A reserva não está cancelada.");
    return new Reservation(id, equipmentId, workFrontId, startsAt, endsAt, "RESERVED", version + 1);
  }

  public Reservation requestCancellation() {
    requireOpen();
    return new Reservation(id, equipmentId, workFrontId, startsAt, endsAt, status, version + 1);
  }

  public Reservation decideCancellation(boolean approved, String reason) {
    return approved ? cancel(reason) : requestCancellation();
  }

  private void requireOpen() {
    if (!status.equals("RESERVED"))
      throw new BusinessException(
          BusinessException.Kind.CONFLICT, "SCHEDULE_CLOSED", "Reserva já encerrada.");
  }

  public Reservation start() {
    requireOpen();
    return new Reservation(id, equipmentId, workFrontId, startsAt, endsAt, status, version + 1);
  }
}
