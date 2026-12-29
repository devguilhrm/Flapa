package com.asagitech.management.synchronization.domain;

import static org.junit.jupiter.api.Assertions.*;

import com.asagitech.management.platform.api.BusinessException;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class OfflineOperationTest {
  @Test
  void deduplicatesOnlySameContentAndRequiresAppliedDependency() {
    var operation =
        new OfflineOperation(
            new UUID(0, 1), new UUID(0, 2), new UUID(0, 3), "OPEN_ORDER", "{}", "hash");
    assertDoesNotThrow(() -> operation.requireSameContent("hash"));
    assertEquals(
        "IDEMPOTENCY_CONFLICT",
        assertThrows(BusinessException.class, () -> operation.requireSameContent("outro")).code());
    assertEquals(
        "DEPENDENCY_PENDING",
        assertThrows(BusinessException.class, () -> operation.requireDependency(false)).code());
    assertDoesNotThrow(() -> operation.requireDependency(true));
  }
}
