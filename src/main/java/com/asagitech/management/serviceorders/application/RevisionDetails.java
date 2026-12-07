package com.asagitech.management.serviceorders.application;

import com.asagitech.management.serviceorders.domain.ChecklistCompletion;
import java.util.List;
import java.util.UUID;

public record RevisionDetails(
    UUID id,
    UUID orderId,
    UUID checklistVersionId,
    long version,
    String status,
    String hash,
    List<Response> responses) {
  public record Response(
      UUID itemId, ChecklistCompletion.Condition condition, String observation) {}
}
