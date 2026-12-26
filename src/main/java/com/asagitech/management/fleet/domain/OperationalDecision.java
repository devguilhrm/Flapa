package com.asagitech.management.fleet.domain;
import java.time.Instant;
import java.util.*;
/** Decisão humana imutável; versões conhecidas são uma prova temporal, não o estado corrente da NC. */
public record OperationalDecision(UUID id,UUID equipmentId,UUID revisionId,UUID actorId,
    UUID workFrontId,long equipmentVersion,boolean released,String reason,Instant decidedAt,
    UUID supersedesId,Map<UUID,Long> impediments) {
  public OperationalDecision {
    Objects.requireNonNull(id); Objects.requireNonNull(equipmentId); Objects.requireNonNull(revisionId);
    Objects.requireNonNull(actorId); Objects.requireNonNull(workFrontId); Objects.requireNonNull(decidedAt);
    if (reason==null || reason.isBlank() || reason.length()>4000 || equipmentVersion<2)
      throw new IllegalArgumentException("Informe motivo de até 4000 caracteres e versão válida.");
    reason=reason.strip(); impediments=Map.copyOf(impediments);
  }
  public String effectiveReason(boolean activeEquipment,boolean validBasis,boolean deactivatedAfter,
      Map<UUID,Long> current,Set<UUID> activeImpediments) {
    if (!activeEquipment) return "EQUIPMENT_INACTIVE";
    if (!activeImpediments.isEmpty()) return "ACTIVE_HIGH_NONCONFORMITY";
    if (!released) return "DECISION";
    if (!validBasis) return "BASIS_SUPERSEDED";
    if (deactivatedAfter) return "REACTIVATION_REQUIRES_DECISION";
    if (!impediments.entrySet().containsAll(current.entrySet())) return "NEW_IMPEDIMENT";
    return "DECISION";
  }
}
