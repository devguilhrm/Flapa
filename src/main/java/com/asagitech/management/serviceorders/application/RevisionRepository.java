package com.asagitech.management.serviceorders.application;

import com.asagitech.management.fleet.api.MeterConfiguration;
import com.asagitech.management.serviceorders.domain.ChecklistCompletion;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public interface RevisionRepository {
  MeterConfiguration meterConfiguration(UUID revisionId);

  Map<String, Object> content(UUID revisionId);

  RevisionDetails rectify(UUID sourceId, UUID id, UUID actorId, String reason);

  RevisionDetails create(UUID orderId, UUID revisionId, UUID checklistVersionId, UUID actorId);

  RevisionDetails get(UUID revisionId);

  void lock(UUID revisionId);

  List<ChecklistCompletion.Item> items(UUID revisionId);

  Map<UUID, ChecklistCompletion.Answer> answers(UUID revisionId);

  void saveAnswers(UUID revisionId, List<RevisionDetails.Response> answers);

  void incrementVersion(UUID revisionId);

  void addEvidence(UUID revisionId, UUID itemId, EvidenceFile file);

  EvidenceFile evidence(UUID evidenceId);

  boolean evidenceExists(UUID evidenceId);

  record EvidenceRemoval(UUID actorId, long baseVersion, String reason) {}

  java.util.Optional<EvidenceRemoval> evidenceRemoval(UUID evidenceId);

  /** Retirada, incremento da revisão e auditoria pertencem à mesma gravação atômica. */
  void removeEvidence(UUID evidenceId, UUID actorId, long baseVersion, String reason);
}
