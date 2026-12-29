package com.asagitech.management.nonconformities.application;

import com.asagitech.management.nonconformities.domain.Nonconformity;
import com.asagitech.management.nonconformities.domain.TreatmentCycle;
import java.time.Instant;
import java.util.*;

public interface TreatmentRepository {
  Nonconformity load(UUID id);

  List<Map<String, Object>> list(
      UUID front, UUID responsible, String status, int limit, int offset);

  Map<String, Object> get(UUID id);

  void lock(UUID id);

  void assign(UUID id, UUID responsible, Instant deadline, String state);

  UUID submit(
      UUID id,
      UUID actor,
      String description,
      Instant startedAt,
      Instant completedAt,
      String state);

  TreatmentCycle cycle(UUID cycle);

  void review(UUID id, UUID cycle, UUID actor, boolean approved, String observation, String state);

  void recordHistory(UUID id, UUID actor, String action, String observation);
}
