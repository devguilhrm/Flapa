package com.asagitech.management.nonconformities.domain;

import com.asagitech.management.platform.api.BusinessException;
import java.time.Instant;
import java.util.UUID;

/** Protege versão, atribuição e transições; autorização por frente pertence à aplicação. */
public record Nonconformity(
    UUID id, UUID workFrontId, UUID responsibleId, TreatmentState state, long version) {
  public void requireVersion(long expectedVersion) {
    if (version != expectedVersion)
      throw new BusinessException(
          BusinessException.Kind.CONFLICT, "VERSION_CONFLICT", "Não conformidade alterada.");
  }

  public TreatmentState assign(Instant deadline) {
    var next = state.assign();
    if (deadline == null) throw new IllegalArgumentException("Informe o prazo.");
    return next;
  }

  public TreatmentState submit(UUID actor, String description, Instant start, Instant now) {
    var next = state.submit();
    if (!actor.equals(responsibleId))
      throw new BusinessException(
          BusinessException.Kind.FORBIDDEN,
          "EXECUTOR_FORBIDDEN",
          "A intervenção pertence ao responsável atribuído.");
    if (description == null
        || description.isBlank()
        || description.length() > 4000
        || start == null
        || start.isAfter(now))
      throw new IllegalArgumentException("Informe intervenção e início válidos.");
    return next;
  }

  public TreatmentState review(
      TreatmentCycle cycle, UUID verifier, boolean approved, String observation) {
    var next = state.review(approved);
    if (cycle == null)
      throw new BusinessException(
          BusinessException.Kind.CONFLICT, "CYCLE_CONFLICT", "Ciclo inválido ou encerrado.");
    cycle.requireReviewable(id, verifier);
    if (observation == null || observation.isBlank() || observation.length() > 4000)
      throw new IllegalArgumentException("Informe a observação.");
    return next;
  }
}
