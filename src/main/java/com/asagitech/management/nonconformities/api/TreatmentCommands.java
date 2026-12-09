package com.asagitech.management.nonconformities.api;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public interface TreatmentCommands {
  java.util.List<Map<String, Object>> list(
      String subject, UUID front, UUID responsible, String status, int limit, int offset);

  Map<String, Object> get(String subject, UUID id);

  Map<String, Object> assign(
      String subject, UUID id, long version, UUID responsible, Instant deadline);

  Map<String, Object> submit(
      String subject, UUID id, long version, String description, Instant startedAt);

  Map<String, Object> review(
      String subject, UUID id, long version, UUID cycleId, boolean approved, String observation);
}
