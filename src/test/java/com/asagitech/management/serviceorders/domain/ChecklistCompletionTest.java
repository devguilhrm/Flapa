package com.asagitech.management.serviceorders.domain;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ChecklistCompletionTest {
  private final UUID item = UUID.randomUUID();

  @Test
  void reportsRequiredResponse() {
    var rule = new ChecklistCompletion.Item(item, true, false, true, true);
    assertEquals(List.of("RESPONSE_REQUIRED"), ChecklistCompletion.pending(rule, null));
  }

  @Test
  void requiresObservationAndVerifiedEvidenceForNonconformity() {
    var rule = new ChecklistCompletion.Item(item, true, true, true, true);
    var answer =
        new ChecklistCompletion.Answer(ChecklistCompletion.Condition.NONCONFORMING, " ", false);
    assertEquals(
        List.of("OBSERVATION_REQUIRED", "EVIDENCE_REQUIRED"),
        ChecklistCompletion.pending(rule, answer));
  }

  @Test
  void rejectsNotApplicableWhenForbidden() {
    var rule = new ChecklistCompletion.Item(item, true, false, false, false);
    var answer =
        new ChecklistCompletion.Answer(ChecklistCompletion.Condition.NOT_APPLICABLE, "", false);
    assertEquals(List.of("NOT_APPLICABLE_FORBIDDEN"), ChecklistCompletion.pending(rule, answer));
  }

  @Test
  void acceptsCompleteNonconformity() {
    var rule = new ChecklistCompletion.Item(item, true, false, true, true);
    var answer =
        new ChecklistCompletion.Answer(
            ChecklistCompletion.Condition.NONCONFORMING, "Vazamento", true);
    assertTrue(ChecklistCompletion.pending(rule, answer).isEmpty());
  }
  @Test
  void requiresJustificationForAllowedNotApplicable() {
    var rule = new ChecklistCompletion.Item(item, true, true, false, false);
    assertEquals(List.of("NOT_APPLICABLE_JUSTIFICATION_REQUIRED"), ChecklistCompletion.pending(rule,
        new ChecklistCompletion.Answer(ChecklistCompletion.Condition.NOT_APPLICABLE, " ", false)));
  }

  @Test
  void acceptsNotApplicableJustifiedByObservationOrVerifiedPhoto() {
    var rule = new ChecklistCompletion.Item(item, true, true, false, false);
    assertTrue(ChecklistCompletion.pending(rule,
        new ChecklistCompletion.Answer(ChecklistCompletion.Condition.NOT_APPLICABLE, "Sem acessório", false)).isEmpty());
    assertTrue(ChecklistCompletion.pending(rule,
        new ChecklistCompletion.Answer(ChecklistCompletion.Condition.NOT_APPLICABLE, null, true)).isEmpty());
  }
}
