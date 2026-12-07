package com.asagitech.management.serviceorders.domain;

import static org.junit.jupiter.api.Assertions.*;

import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ServiceOrderTest {
  private final Instant openedAt = Instant.parse("2026-12-06T03:00:00Z");

  @Test
  void cancelsOpenOrderWithReason() {
    var order = new ServiceOrder(UUID.randomUUID(), UUID.randomUUID(), openedAt);
    order.cancel("Equipamento indisponível", openedAt.plusSeconds(60));
    assertEquals(ServiceOrder.Status.CANCELLED, order.status());
  }

  @Test
  void rejectsBlankCancellationReason() {
    var order = new ServiceOrder(UUID.randomUUID(), UUID.randomUUID(), openedAt);
    assertThrows(IllegalArgumentException.class, () -> order.cancel("  ", openedAt));
    assertEquals(ServiceOrder.Status.OPEN, order.status());
  }

  @Test
  void rejectsCancellationBeforeOpening() {
    var order = new ServiceOrder(UUID.randomUUID(), UUID.randomUUID(), openedAt);
    assertThrows(
        IllegalArgumentException.class,
        () -> order.cancel("Cancelamento solicitado", openedAt.minusSeconds(1)));
  }

  @Test
  void rejectsSecondCancellation() {
    var order = new ServiceOrder(UUID.randomUUID(), UUID.randomUUID(), openedAt);
    order.cancel("Equipamento indisponível", openedAt);
    assertThrows(
        IllegalStateException.class, () -> order.cancel("Outro motivo", openedAt.plusSeconds(1)));
  }
}
