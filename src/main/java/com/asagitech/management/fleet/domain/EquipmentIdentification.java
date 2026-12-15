package com.asagitech.management.fleet.domain;

import java.util.Locale;

/** Identificadores opcionais; ausência é null, placa é normalizada e QR preserva caixa. */
public record EquipmentIdentification(String assetNumber, String licensePlate, String serialNumber, String qrToken, Integer manufactureYear, String internalCode) {
  public EquipmentIdentification(String assetNumber, String licensePlate, String serialNumber, String qrToken) {
    this(assetNumber, licensePlate, serialNumber, qrToken, null, null);
  }
  public EquipmentIdentification {
    internalCode = normalize(internalCode, 160, false);
    if (manufactureYear != null && (manufactureYear < 1 || manufactureYear > 9999))
      throw new IllegalArgumentException("Informe ano de fabricação entre 1 e 9999.");
    assetNumber = normalize(assetNumber, 160, true);
    serialNumber = normalize(serialNumber, 160, true);
    qrToken = normalize(qrToken, 255, false);
    licensePlate = normalize(licensePlate, 40, true);
    if (licensePlate != null) {
      licensePlate = licensePlate.replaceAll("[\\s-]", "");
      if (!licensePlate.matches("[A-Z0-9]{1,20}"))
        throw new IllegalArgumentException("Informe uma placa válida.");
    }
  }
  private static String normalize(String value, int maximum, boolean uppercase) {
    if (value == null || value.isBlank()) return null;
    String result = value.strip();
    if (uppercase) result = result.toUpperCase(Locale.ROOT);
    if (result.length() > maximum || result.chars().anyMatch(Character::isISOControl))
      throw new IllegalArgumentException("Identificador inválido ou maior que o permitido.");
    return result;
  }
  public static EquipmentIdentification empty() { return new EquipmentIdentification(null, null, null, null); }
}
