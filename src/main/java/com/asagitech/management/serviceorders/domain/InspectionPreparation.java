package com.asagitech.management.serviceorders.domain;

import com.asagitech.management.platform.api.BusinessException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

/** Conteúdo declarado pelo executor; recebimento central não substitui o instante da leitura. */
public record InspectionPreparation(
    String location,
    String operator,
    String notes,
    BigDecimal hourMeter,
    BigDecimal odometer,
    Instant observedAt) {
  public InspectionPreparation {
    location = text(location, 200);
    operator = text(operator, 200);
    notes = text(notes, 4000);
    hourMeter = reading(hourMeter, 2, 18);
    odometer = reading(odometer, 0, 18);
    if ((hourMeter != null || odometer != null) && observedAt == null)
      throw new IllegalArgumentException("Informe o instante da leitura.");
    if (hourMeter == null && odometer == null) observedAt = null;
  }

  private static String text(String value, int max) {
    value = value == null ? "" : value.strip();
    if (value.length() > max)
      throw new IllegalArgumentException("Texto excede " + max + " caracteres.");
    return value;
  }

  private static BigDecimal reading(BigDecimal value, int scale, int precision) {
    if (value == null) return null;
    try {
      value = value.setScale(scale, RoundingMode.UNNECESSARY);
    } catch (ArithmeticException invalid) {
      throw new IllegalArgumentException("Precisão inválida da leitura.");
    }
    if (value.signum() < 0 || value.precision() > precision)
      throw new IllegalArgumentException("Leitura negativa ou fora da capacidade numérica.");
    return value;
  }

  public void requireChronological(InspectionPreparation other) {
    if (observedAt == null || other.observedAt == null) return;
    compare(hourMeter, other.hourMeter, observedAt.compareTo(other.observedAt));
    compare(odometer, other.odometer, observedAt.compareTo(other.observedAt));
  }

  private static void compare(BigDecimal value, BigDecimal other, int time) {
    if (value == null || other == null) return;
    int comparison = value.compareTo(other);
    if ((time >= 0 && comparison < 0) || (time < 0 && comparison > 0))
      throw new BusinessException(
          BusinessException.Kind.INVALID,
          "MEASUREMENT_REGRESSION",
          "A leitura deve respeitar as leituras anterior e posterior do equipamento. Corrija valor"
              + " ou instante.");
  }
}
