package com.asagitech.management.nonconformities.domain;

import com.asagitech.management.platform.api.BusinessException;
import java.time.Instant;
import java.util.*;

/** Tentativa submetida e seus executores preservados para verificação independente. */
public record TreatmentCycle(
    UUID id, UUID nonconformityId, Instant submittedAt, Instant closedAt, Set<UUID> executors) {
  public TreatmentCycle {
    executors = Set.copyOf(executors);
  }

  public void requireReviewable(UUID ownerId, UUID verifier) {
    if (!ownerId.equals(nonconformityId) || submittedAt == null || closedAt != null)
      throw new BusinessException(
          BusinessException.Kind.CONFLICT, "CYCLE_CONFLICT", "Ciclo inválido ou encerrado.");
    if (executors.contains(verifier))
      throw new BusinessException(
          BusinessException.Kind.FORBIDDEN,
          "SELF_REVIEW_FORBIDDEN",
          "Outro usuário deve verificar a correção.");
  }
}
