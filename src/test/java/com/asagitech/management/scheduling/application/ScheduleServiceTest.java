package com.asagitech.management.scheduling.application;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.TransactionRunner;
import java.time.Instant;
import java.util.*;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;

class ScheduleServiceTest {

  @Test
  void repeatedCancellationReturnsPreservedResult() {
    var repository = mock(ScheduleRepository.class);
    var access = mock(AccessPolicy.class);
    var row =
        new ScheduleRepository.Reservation(
            new UUID(0, 1),
            new UUID(0, 2),
            new UUID(0, 3),
            new UUID(0, 4),
            Instant.parse("2026-12-10T10:00:00Z"),
            Instant.parse("2026-12-10T11:00:00Z"),
            "CANCELLED",
            null,
            "Indisponível",
            2);
    when(repository.find(row.id(), true)).thenReturn(Optional.of(row));
    TransactionRunner transactions =
        new TransactionRunner() {
          public <T> T execute(Supplier<T> action) {
            return action.get();
          }
        };
    var service =
        new ScheduleService(
            repository,
            access,
            transactions,
            mock(com.asagitech.management.serviceorders.api.OrderScheduling.class),
            mock(com.asagitech.management.documents.api.RevisionReports.class),
            mock(com.asagitech.management.fleet.api.EquipmentAccess.class),
            mock(com.asagitech.management.checklists.api.ChecklistDefinition.class),
            mock(com.asagitech.management.nonconformities.api.TreatmentCommands.class),
            mock(ScheduleChanges.class),
            mock(com.asagitech.management.serviceorders.api.ScheduledOrders.class));
    assertEquals(row, service.cancel("ator", row.id(), 1, "Indisponível"));
    verify(repository, never()).cancel(any(), any());
    assertThrows(
        com.asagitech.management.platform.api.BusinessException.class,
        () -> service.cancel("ator", row.id(), 1, "Outro motivo"));
  }
}
