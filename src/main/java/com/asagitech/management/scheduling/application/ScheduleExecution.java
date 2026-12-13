package com.asagitech.management.scheduling.application;

import java.util.Objects;
import java.util.UUID;

public record ScheduleExecution(UUID equipmentId, UUID checklistVersionId, String operator) {
  public ScheduleExecution {
    Objects.requireNonNull(equipmentId);
    operator = operator == null ? "" : operator.strip();
    if (operator.length() > 160)
      throw new IllegalArgumentException("Nome do operador excede 160 caracteres.");
  }
}
