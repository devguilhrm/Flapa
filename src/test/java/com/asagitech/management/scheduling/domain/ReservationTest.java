package com.asagitech.management.scheduling.domain;

import static org.junit.jupiter.api.Assertions.*;

import com.asagitech.management.platform.api.BusinessException;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ReservationTest {
  private final Instant start = Instant.parse("2026-12-10T10:00:00Z");

  private Reservation reservation(String status) {
    return new Reservation(
        new UUID(0, 1), new UUID(0, 2), new UUID(0, 3), start, start.plusSeconds(3600), status, 1);
  }

  @Test
  void rejectsEmptyIntervalAndStaleVersion() {
    assertThrows(
        IllegalArgumentException.class,
        () ->
            new Reservation(
                new UUID(0, 1), new UUID(0, 2), new UUID(0, 3), start, start, "RESERVED", 1));
    assertThrows(BusinessException.class, () -> reservation("RESERVED").requireVersion(2));
  }

  @Test
  void requiresOpenReservationForAttendanceAndCancellation() {
    assertDoesNotThrow(() -> reservation("RESERVED").fulfill());
    assertDoesNotThrow(() -> reservation("RESERVED").cancel("Indisponível"));
    assertThrows(BusinessException.class, () -> reservation("FULFILLED").cancel("Indisponível"));
    assertThrows(BusinessException.class, () -> reservation("CANCELLED").fulfill());
  }
}
