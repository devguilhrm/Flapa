package com.asagitech.management.serviceorders.domain;

import static org.junit.jupiter.api.Assertions.*;

import com.asagitech.management.platform.api.BusinessException;
import java.math.BigDecimal;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class InspectionPreparationTest {
  InspectionPreparation reading(String hours, String km, String at) {
    return new InspectionPreparation(
        "Pátio",
        "Ana",
        "Conferido",
        hours == null ? null : new BigDecimal(hours),
        km == null ? null : new BigDecimal(km),
        at == null ? null : Instant.parse(at));
  }

  @Test
  void rejectsNegativeFractionalKilometersAndCapacityOverflow() {
    for (String invalid : new String[] {"-0.01", "1.001", "10000000000000000"})
      assertThrows(
          IllegalArgumentException.class, () -> reading(invalid, null, "2026-12-13T10:00:00Z"));
    for (String invalid : new String[] {"-1", "1.1", "1000000000000000000"})
      assertThrows(
          IllegalArgumentException.class, () -> reading(null, invalid, "2026-12-13T10:00:00Z"));
    assertDoesNotThrow(
        () -> reading("9999999999999999.99", "999999999999999999", "2026-12-13T10:00:00Z"));
    assertThrows(IllegalArgumentException.class, () -> reading("1", null, null));
  }

  @Test
  void acceptsEqualReadingsAndDistinguishesEventTimeFromArrival() {
    var early = reading("100", null, "2026-12-13T10:00:00Z");
    var late = reading("200", null, "2026-12-13T12:00:00Z");
    var middle = reading("150", null, "2026-12-13T11:00:00Z");
    assertDoesNotThrow(() -> {
      middle.requireChronological(early);
      middle.requireChronological(late);
    });
    assertDoesNotThrow(
        () -> early.requireChronological(reading("100", null, "2026-12-13T09:00:00Z")));
    assertThrows(
        BusinessException.class,
        () -> reading("99", null, "2026-12-13T11:00:00Z").requireChronological(early));
    assertThrows(
        BusinessException.class,
        () -> reading("201", null, "2026-12-13T11:00:00Z").requireChronological(late));
  }

  @Test
  void keepsMeterTypesIndependentAndAllowsMissingReadingsWithoutInventingZero() {
    var hours = reading("100", null, "2026-12-13T10:00:00Z");
    assertDoesNotThrow(
        () -> reading(null, "10", "2026-12-13T11:00:00Z").requireChronological(hours));
    assertDoesNotThrow(() -> reading(null, null, null).requireChronological(hours));
  }
}
