package com.asagitech.management.fleet.domain;

import com.asagitech.management.platform.api.BusinessException;
import java.util.*;

/** Ativo de frota; a frente corrente muda sem reescrever execuções históricas. */
public record Equipment(
    UUID id, UUID modelId, UUID workFrontId, String fleetNumber, boolean active, long version,
    EquipmentIdentification identification) {
  public Equipment(UUID id, UUID modelId, UUID workFrontId, String fleetNumber, boolean active, long version) {
    this(id, modelId, workFrontId, fleetNumber, active, version, EquipmentIdentification.empty());
  }
  public Equipment {
    if (identification == null) identification = EquipmentIdentification.empty();
    if (id == null || modelId == null || workFrontId == null)
      throw new IllegalArgumentException("Informe identidade, modelo e frente do equipamento.");
    if (fleetNumber == null
        || fleetNumber.isBlank()
        || fleetNumber.strip().length() > 50
        || version < 1)
      throw new IllegalArgumentException("Informe frota de até 50 caracteres e versão válida.");
    fleetNumber = fleetNumber.strip().toUpperCase(Locale.ROOT);
  }

  public void requireVersion(long expected) {
    if (version != expected)
      throw new BusinessException(
          BusinessException.Kind.CONFLICT,
          "VERSION_CONFLICT",
          "Equipamento alterado. Recarregue os dados.");
  }

  public void requireActive() {
    if (!active)
      throw new BusinessException(
          BusinessException.Kind.CONFLICT, "EQUIPMENT_INACTIVE", "Equipamento baixado.");
  }

  public Equipment edit(UUID model, String fleet) {
    return edit(model, fleet, identification);
  }

  public Equipment edit(UUID model, String fleet, EquipmentIdentification identity) {
    requireActive();
    return new Equipment(id, model, workFrontId, fleet, true, version + 1, identity);
  }

  public Equipment transfer(UUID front, String reason) {
    if (reason == null || reason.isBlank() || reason.strip().length() > 4000)
      throw new IllegalArgumentException("Informe o motivo da transferência.");
    requireActive();
    if (workFrontId.equals(front))
      throw new IllegalArgumentException("Equipamento já está nesta frente.");
    return new Equipment(id, modelId, front, fleetNumber, true, version + 1, identification);
  }

  public Equipment deactivate(String reason) {
    requireActive();
    if (reason == null || reason.isBlank() || reason.length() > 4000)
      throw new IllegalArgumentException("Informe o motivo da baixa.");
    return new Equipment(id, modelId, workFrontId, fleetNumber, false, version + 1, identification);
  }

  public Equipment reactivate(String reason) {
    if (active)
      throw new BusinessException(BusinessException.Kind.CONFLICT,
          "EQUIPMENT_ALREADY_ACTIVE", "Equipamento já está ativo.");
    if (reason == null || reason.isBlank() || reason.length() > 4000)
      throw new IllegalArgumentException("Informe o motivo da reativação.");
    return new Equipment(id, modelId, workFrontId, fleetNumber, true, version + 1, identification);
  }
}
