package com.asagitech.management.nonconformities.application;

import com.asagitech.management.nonconformities.api.TreatmentCommands.CorrectionFile;
import com.asagitech.management.nonconformities.api.TreatmentFilter;
import com.asagitech.management.nonconformities.domain.Nonconformity;
import com.asagitech.management.nonconformities.domain.TreatmentCycle;
import java.time.Instant;
import java.util.*;

public interface TreatmentRepository {
  Nonconformity load(UUID id);

  List<Map<String, Object>> reinspectionCandidates(UUID id, UUID actor, int limit, int offset);

  Optional<Map<String, Object>> eligibleReinspection(UUID id, UUID revision, UUID actor);

  boolean reinspectionLinked(UUID id, UUID revision);

  void linkReinspection(UUID id, UUID response, UUID actor, Instant now);

  CorrectionFile evidence(UUID nonconformityId, UUID evidenceId);

  List<Map<String, Object>> list(UUID front, TreatmentFilter filter, int limit, int offset);

  long count(UUID front, TreatmentFilter filter);

  Map<String, Object> get(UUID id);

  void lock(UUID id);

  void assign(UUID id, UUID responsible, Instant deadline, String state);

  UUID submit(
      UUID id,
      UUID actor,
      String description,
      Instant startedAt,
      Instant completedAt,
      String state,
      String absenceReason,
      CorrectionFile file);

  TreatmentCycle cycle(UUID cycle);

  void review(UUID id, UUID cycle, UUID actor, boolean approved, String observation, String state);

  void recordHistory(UUID id, UUID actor, String action, String observation);
}
