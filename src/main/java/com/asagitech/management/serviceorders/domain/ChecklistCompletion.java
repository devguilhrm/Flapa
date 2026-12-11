package com.asagitech.management.serviceorders.domain;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public final class ChecklistCompletion {
  private ChecklistCompletion() {}

  public enum Condition {
    CONFORMING,
    NONCONFORMING,
    NOT_APPLICABLE
  }

  public record Item(
      UUID id,
      boolean required,
      boolean allowsNotApplicable,
      boolean observationRequired,
      boolean evidenceRequired) {}

  public record Answer(Condition condition, String observation, boolean verifiedEvidence) {}

  public static List<String> pending(Item item, Answer answer) {
    var pending = new ArrayList<String>();
    if (answer == null || answer.condition() == null) {
      return item.required() ? List.of("RESPONSE_REQUIRED") : List.of();
    }
    if (answer.condition() == Condition.NOT_APPLICABLE && !item.allowsNotApplicable()) {
      pending.add("NOT_APPLICABLE_FORBIDDEN");
    }
    if (answer.condition() == Condition.NOT_APPLICABLE && item.allowsNotApplicable()
        && (answer.observation() == null || answer.observation().isBlank())
        && !answer.verifiedEvidence()) {
      pending.add("NOT_APPLICABLE_JUSTIFICATION_REQUIRED");
    }
    if (answer.condition() == Condition.NONCONFORMING) {
      if (item.observationRequired()
          && (answer.observation() == null || answer.observation().isBlank())) {
        pending.add("OBSERVATION_REQUIRED");
      }
      if (item.evidenceRequired() && !answer.verifiedEvidence()) {
        pending.add("EVIDENCE_REQUIRED");
      }
    }
    return List.copyOf(pending);
  }
}
