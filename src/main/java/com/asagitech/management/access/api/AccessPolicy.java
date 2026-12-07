package com.asagitech.management.access.api;

import java.util.UUID;

public interface AccessPolicy {
  UUID actor(String subject);

  void requireWorkFront(UUID actorId, UUID workFrontId);
}
