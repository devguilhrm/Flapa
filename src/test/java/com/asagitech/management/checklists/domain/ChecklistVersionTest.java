package com.asagitech.management.checklists.domain;

import static org.junit.jupiter.api.Assertions.*;

import java.util.*;
import org.junit.jupiter.api.Test;

class ChecklistVersionTest {
  @Test
  void rejectsCodeLongerThanDatabaseContract() {
    var version = new ChecklistVersion(new UUID(0, 1));
    assertThrows(
        IllegalArgumentException.class, () -> version.addGroup(group(2, 3, "A".repeat(41))));
  }

  private ChecklistVersion.Group group(long id, long item, String code) {
    return new ChecklistVersion.Group(
        new UUID(0, id),
        "Segurança",
        List.of(
            new ChecklistVersion.Item(new UUID(0, item), code, "Freio", true, false, true, true, null)));
  }

  @Test
  void publicationFreezesContentAndRules() {
    var version = new ChecklistVersion(new UUID(0, 1));
    version.addGroup(group(2, 3, "FREIO"));
    version.publish();
    assertThrows(IllegalStateException.class, () -> version.addGroup(group(4, 5, "CINTO")));
    assertThrows(UnsupportedOperationException.class, () -> version.groups().clear());
    assertThrows(
        UnsupportedOperationException.class, () -> version.groups().getFirst().items().clear());
  }

  @Test
  void rejectsEmptyAndRepeatedCodesAcrossGroups() {
    var version = new ChecklistVersion(new UUID(0, 1));
    assertThrows(IllegalArgumentException.class, version::publish);
    version.addGroup(group(2, 3, "FREIO"));
    version.addGroup(group(4, 5, "FREIO"));
    assertThrows(IllegalArgumentException.class, version::publish);
  }
}
