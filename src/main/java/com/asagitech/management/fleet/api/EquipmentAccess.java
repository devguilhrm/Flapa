package com.asagitech.management.fleet.api;

import java.util.UUID;

/** Leitura operacional; locks participam da transação local do consumidor. */
public interface EquipmentAccess {
  record Snapshot(UUID id, UUID workFrontId, UUID categoryId, boolean active) {}

  Snapshot current(UUID equipmentId);

  Snapshot lockActive(UUID equipmentId);

  void lock(UUID equipmentId);
}
