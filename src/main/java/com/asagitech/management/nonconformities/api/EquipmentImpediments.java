package com.asagitech.management.nonconformities.api;
import java.util.*;
/** Fatos impeditivos de toda a vida do equipamento; uso interno pela política de Frota. */
public interface EquipmentImpediments {
  record Facts(Map<UUID,Long> versions, Set<UUID> active) {
    public Facts { versions=Map.copyOf(versions); active=Set.copyOf(active); }
  }
  Facts forEquipment(UUID equipmentId);
}
