package com.asagitech.management.serviceorders.api;

import java.util.UUID;

/** Abre e inicia a inspeção na transação local da programação. */
public interface ScheduledOrders {
  record Execution(UUID orderId, UUID revisionId) {}

  Execution start(String subject, UUID equipmentId, UUID workFrontId, UUID checklistVersionId);

  boolean isCancelled(String subject, UUID orderId);
}
