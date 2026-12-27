package com.asagitech.management.nonconformities.api;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public interface TreatmentCommands {
  record CorrectionFile(UUID id, String name, String contentType, String sha256, byte[] content) {
    public CorrectionFile {
      content = content == null ? null : content.clone();
    }

    @Override
    public byte[] content() {
      return content == null ? null : content.clone();
    }
  }

  CorrectionFile evidence(String subject, UUID nonconformityId, UUID evidenceId);

  java.util.List<Map<String, Object>> list(
      String subject, UUID front, TreatmentFilter filter, int limit, int offset);

  long count(String subject, UUID front, TreatmentFilter filter);

  java.util.List<Map<String, Object>> reinspectionCandidates(
      String subject, UUID id, int limit, int offset);

  Map<String, Object> linkReinspection(String subject, UUID id, long version, UUID revision);

  Map<String, Object> get(String subject, UUID id);

  Map<String, Object> assign(
      String subject, UUID id, long version, UUID responsible, Instant deadline);

  Map<String, Object> submit(
      String subject,
      UUID id,
      long version,
      String description,
      Instant startedAt,
      String absenceReason,
      CorrectionFile file);

  Map<String, Object> review(
      String subject, UUID id, long version, UUID cycleId, boolean approved, String observation);
}
