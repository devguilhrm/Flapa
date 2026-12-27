package com.asagitech.management.serviceorders.api;

import java.util.Optional;
import java.util.UUID;

public interface OrderOperationExecutor {
  record Origin(UUID orderId, UUID revisionId, UUID workFrontId) {}
  String execute(String subject, String type, String payload);

  void authorizeReplay(String subject, String type, String payload);

  Optional<Origin> origin(String subject, String type, String payload);
}
