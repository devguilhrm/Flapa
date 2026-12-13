package com.asagitech.management.platform.api;

import java.util.Map;
import java.util.UUID;

public interface EventOutbox {
  void append(UUID aggregateId, long version, UUID orderId, UUID actorId, String type);

  void append(UUID aggregateId, long version, UUID actorId, String type, Map<String, Object> facts);
}
