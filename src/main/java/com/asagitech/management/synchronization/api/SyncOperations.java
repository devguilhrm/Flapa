package com.asagitech.management.synchronization.api;

import java.util.UUID;

public interface SyncOperations {
  record Receipt(UUID operationId, String state, String result) {}

  void register(String subject, UUID deviceId, String description);

  Receipt apply(
      String subject,
      UUID deviceId,
      UUID operationId,
      UUID dependency,
      String type,
      String payload);
}
