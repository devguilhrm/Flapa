package com.asagitech.management.nonconformities.api;

import java.util.UUID;

/** Contrato de escrita da NC durante a transação local de selagem. */
public interface NonconformityRegistration {
  record Finding(
      UUID id,
      UUID itemId,
      UUID componentId,
      UUID defectTypeId,
      String severity,
      String description) {}

  void register(UUID revisionId, UUID actorId, Finding finding);
}
