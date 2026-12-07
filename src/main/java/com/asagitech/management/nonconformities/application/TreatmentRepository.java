package com.asagitech.management.nonconformities.application;

import java.time.Instant;
import java.util.*;

public interface TreatmentRepository {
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

  boolean isCurrentCycle(UUID id, UUID cycle);

  boolean executedBy(UUID cycle, UUID actor);

  void review(UUID id, UUID cycle, UUID actor, boolean approved, String observation, String state);

  void recordHistory(UUID id, UUID actor, String action, String observation);
}
