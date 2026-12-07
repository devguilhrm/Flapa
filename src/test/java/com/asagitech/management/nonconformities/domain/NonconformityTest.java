package com.asagitech.management.nonconformities.domain;

import static org.junit.jupiter.api.Assertions.*;

import com.asagitech.management.platform.api.BusinessException;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;

class NonconformityTest {
  private final UUID id = new UUID(0, 1), executor = new UUID(0, 2), verifier = new UUID(0, 3);
  private final Instant now =
      Clock.fixed(Instant.parse("2026-12-07T12:00:00Z"), ZoneOffset.UTC).instant();

  private Nonconformity model(TreatmentState state) {
    return new Nonconformity(id, new UUID(0, 4), executor, state, 3);
  }

  @Test
  void assignsAndRejectsStaleVersion() {
    assertEquals(TreatmentState.ASSIGNED, model(TreatmentState.OPEN).assign(now));
    assertThrows(BusinessException.class, () -> model(TreatmentState.OPEN).requireVersion(2));
    assertThrows(IllegalArgumentException.class, () -> model(TreatmentState.OPEN).assign(null));
  }

  @Test
  void onlyResponsibleSubmitsValidIntervention() {
    var model = model(TreatmentState.ASSIGNED);
    assertEquals(TreatmentState.AWAITING_REVIEW, model.submit(executor, "Troca", now, now));
    assertThrows(BusinessException.class, () -> model.submit(verifier, "Troca", now, now));
    assertThrows(
        IllegalArgumentException.class,
        () -> model.submit(executor, "Troca", now.plusSeconds(1), now));
  }

  @Test
  void independentReviewClosesOrAllowsNextAttempt() {
    var cycle = new TreatmentCycle(new UUID(0, 5), id, now, null, Set.of(executor));
    var model = model(TreatmentState.AWAITING_REVIEW);
    assertEquals(TreatmentState.COMPLETED, model.review(cycle, verifier, true, "Verificado"));
    assertEquals(TreatmentState.IN_PROGRESS, model.review(cycle, verifier, false, "Reprovado"));
    assertEquals(
        "SELF_REVIEW_FORBIDDEN",
        assertThrows(
                BusinessException.class, () -> model.review(cycle, executor, true, "Verificado"))
            .code());
  }

  @Test
  void rejectsClosedCycleAndCycleFromAnotherNonconformity() {
    var model = model(TreatmentState.AWAITING_REVIEW);
    for (var cycle :
        List.of(
            new TreatmentCycle(new UUID(0, 5), id, now, now, Set.of(executor)),
            new TreatmentCycle(new UUID(0, 6), new UUID(0, 99), now, null, Set.of(executor))))
      assertEquals(
          "CYCLE_CONFLICT",
          assertThrows(
                  BusinessException.class, () -> model.review(cycle, verifier, true, "Verificado"))
              .code());
  }
}
