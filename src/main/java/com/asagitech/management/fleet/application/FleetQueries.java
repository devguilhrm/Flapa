package com.asagitech.management.fleet.application;

import java.util.*;

public interface FleetQueries {

  record Filter(UUID front, boolean includeInactive, String query, UUID modelId,
      UUID manufacturerId, UUID categoryId, Boolean active, String fleetNumber,
      String licensePlate, String plateEnding, String assetNumber, int limit, int offset) {}
  record Page(List<Map<String, Object>> items, long total, int limit, int offset) {
    public boolean hasNext() { return (long) offset + items.size() < total; }
  }
  Page equipment(String subject, Filter filter);
}
