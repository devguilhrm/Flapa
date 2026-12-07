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

  private void requireOpen() {
    if (!status.equals("RESERVED"))
      throw new BusinessException(
          BusinessException.Kind.CONFLICT, "SCHEDULE_CLOSED", "Reserva já encerrada.");
  }
}
