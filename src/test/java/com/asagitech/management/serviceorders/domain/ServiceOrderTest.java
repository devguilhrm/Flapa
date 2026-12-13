package com.asagitech.management.serviceorders.domain;

import static org.junit.jupiter.api.Assertions.*;

import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ServiceOrderTest {

  @Test
  void refusesInconsistentStoredCancellation() {
    assertThrows(
        IllegalArgumentException.class,
        () ->
            new ServiceOrder(
                new UUID(0, 1),
                new UUID(0, 2),
                new UUID(0, 3),
                openedAt,
                ServiceOrder.Status.CANCELLED,
                2,
                null,
                null));
  }

  private final Instant openedAt = Instant.parse("2026-12-06T03:00:00Z");

  @Test
  void executionRequiresResponsibleConfirmedRevisionAndPreservesCentralTimes() {
    var actor = new UUID(0, 7);
    var order = new ServiceOrder(new UUID(0, 1), new UUID(0, 2), openedAt);
    order.start(1, actor, openedAt.plusSeconds(1));
    assertThrows(
        com.asagitech.management.platform.api.BusinessException.class,
        () -> order.start(1, actor, openedAt.plusSeconds(2)));
    assertThrows(
        com.asagitech.management.platform.api.BusinessException.class,
        () -> order.complete(2, new UUID(0, 8), openedAt.plusSeconds(2), true));
    assertThrows(
        com.asagitech.management.platform.api.BusinessException.class,
        () -> order.complete(2, actor, openedAt.plusSeconds(2), false));
    order.complete(2, actor, openedAt.plusSeconds(3), true);
    assertEquals(ServiceOrder.Status.COMPLETED, order.status());
    assertEquals(3, order.version());
    var restored =
        new ServiceOrder(
            order.id(),
            order.equipmentId(),
            order.workFrontId(),
            order.openedAt(),
            order.status(),
            order.version(),
            null,
            null,
            order.responsibleId(),
            order.startedAt(),
            order.completedAt());
    assertEquals(openedAt.plusSeconds(1), restored.startedAt());
    assertEquals(openedAt.plusSeconds(3), restored.completedAt());
    assertThrows(
        com.asagitech.management.platform.api.BusinessException.class,
        () -> restored.cancel(3, "Não apagar conclusão", openedAt.plusSeconds(4)));
  }

  @Test
  void reconstitutesHistoryAndRejectsStaleCancellation() {
    var front = new UUID(0, 3);
    var order =
        new ServiceOrder(
            new UUID(0, 1),
            new UUID(0, 2),
            front,
            openedAt,
            ServiceOrder.Status.OPEN,
            3,
            null,
            null);
    assertThrows(
        com.asagitech.management.platform.api.BusinessException.class,
        () -> order.cancel(2, "Indisponível", openedAt));
    order.cancel(3, "Indisponível", openedAt.plusSeconds(1));
    assertEquals(4, order.version());
    assertEquals(front, order.workFrontId());
    var restored =
        new ServiceOrder(
            order.id(),
            order.equipmentId(),
            order.workFrontId(),
            order.openedAt(),
            order.status(),
            order.version(),
            order.cancellationReason(),
            order.cancelledAt());
    assertThrows(
        com.asagitech.management.platform.api.BusinessException.class,
        () -> restored.cancel(4, "Outro", openedAt.plusSeconds(2)));
  }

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
