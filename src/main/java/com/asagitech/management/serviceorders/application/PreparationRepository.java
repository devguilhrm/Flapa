package com.asagitech.management.serviceorders.application;

import com.asagitech.management.serviceorders.domain.InspectionPreparation;
import java.time.Instant;
import java.util.*;

/** Histórico imutável dos comandos e projeção da preparação vigente por revisão. */
public interface PreparationRepository {
  record Entry(
      UUID id,
      UUID revisionId,
      UUID actorId,
      long baseVersion,
      InspectionPreparation details,
      Instant receivedAt,
      String correctionReason) {}

  Optional<UUID> sourceRevision(UUID revisionId);

  Optional<Entry> find(UUID id);

  Optional<Entry> current(UUID revisionId);

  List<InspectionPreparation> readingSequence(UUID equipmentId, UUID orderId, UUID revisionId);

  void append(
      UUID id, UUID revisionId, UUID actorId, long baseVersion, InspectionPreparation details, String correctionReason);
}
