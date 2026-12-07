package com.asagitech.management.platform.api;

import java.util.UUID;

public interface EventOutbox {
  void append(UUID aggregateId, long version, UUID orderId, UUID actorId, String type);
}
