package com.asagitech.management.serviceorders.application;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface OccurrenceRepository {
  record Filter(
      UUID equipmentId,
      String status,
      String severity,
      String query,
      Instant from,
      Instant to,
      int limit,
      int offset) {}

  record Entry(
      String id,
      UUID responseId,
      UUID revisionId,
      UUID orderId,
      UUID equipmentId,
      UUID nonconformityId,
      String fleetNumber,
      String equipmentName,
      String itemDescription,
      String description,
      String severity,
      String status,
      String componentName,
      String defectTypeName,
      String responsibleName,
      Instant deadline,
      Instant recordedAt) {}

  record Page(List<Entry> items, long total, int limit, int offset) {
    public boolean hasNext() {
      return (long) offset + items.size() < total;
    }
  }

  Page search(UUID front, UUID owner, Filter filter);
}
