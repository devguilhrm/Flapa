package com.asagitech.management.fleet.domain;

import static org.junit.jupiter.api.Assertions.*;

import com.asagitech.management.platform.api.BusinessException;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class EquipmentTest {
  @Test
  void rejectsMissingIdentityAsInvalidInput() {
    assertThrows(
        IllegalArgumentException.class,
        () -> new Equipment(new UUID(0, 1), null, new UUID(0, 3), "FL-001", true, 1));
  }

  private final UUID id = new UUID(0, 1), model = new UUID(0, 2), front = new UUID(0, 3);

  @Test
  void normalizesFleetAndPreservesIdentityAcrossTransfer() {
    var before = new Equipment(id, model, front, " fl-001 ", true, 1);
    assertEquals("FL-001", before.fleetNumber());
    var after = before.transfer(new UUID(0, 4), "Realocação operacional");
    assertEquals(id, after.id());
    assertEquals(2, after.version());
    assertEquals(front, before.workFrontId());
    assertThrows(BusinessException.class, () -> after.requireVersion(1));
  }

  @Test
  void inactiveEquipmentRejectsWritesAndRequiresReason() {
    var before = new Equipment(id, model, front, "FL-001", true, 1);
    assertThrows(IllegalArgumentException.class, () -> before.deactivate(" "));
    var inactive = before.deactivate("Baixa patrimonial");
    assertThrows(BusinessException.class, () -> inactive.transfer(new UUID(0, 4), "Realocação operacional"));
    assertThrows(BusinessException.class, () -> inactive.edit(model, "FL-002"));
  }
}
