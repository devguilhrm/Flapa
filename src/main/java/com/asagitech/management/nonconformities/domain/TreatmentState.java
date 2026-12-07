package com.asagitech.management.nonconformities.domain;

public enum TreatmentState {
  OPEN,
  ASSIGNED,
  IN_PROGRESS,
  AWAITING_REVIEW,
  COMPLETED,
  CANCELLED;

  public TreatmentState assign() {
    if (this != OPEN && this != ASSIGNED)
      throw new com.asagitech.management.platform.api.InvalidTransitionException(
          "Atribuição indisponível neste estado.");
    return ASSIGNED;
  }

  public TreatmentState submit() {
    if (this != ASSIGNED && this != IN_PROGRESS)
      throw new com.asagitech.management.platform.api.InvalidTransitionException(
          "Atribua a não conformidade antes de tratar.");
    return AWAITING_REVIEW;
  }

  public TreatmentState review(boolean approved) {
    if (this != AWAITING_REVIEW)
      throw new com.asagitech.management.platform.api.InvalidTransitionException(
          "Não existe correção aguardando verificação.");
    return approved ? COMPLETED : IN_PROGRESS;
  }
}
