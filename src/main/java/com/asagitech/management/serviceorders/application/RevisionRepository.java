package com.asagitech.management.serviceorders.application;

import com.asagitech.management.serviceorders.domain.ChecklistCompletion;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public interface RevisionRepository {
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
}
