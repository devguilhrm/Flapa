package com.asagitech.management.access.api;

import java.util.List;
import java.util.UUID;

public interface AccessPolicy {
  UUID actor(String subject);

  void requireWorkFront(UUID actorId, UUID workFrontId);

  boolean manages(UUID actorId);

  List<UUID> managersOf(UUID workFrontId);

  void requireManager(UUID actorId);

  void requireOwnership(UUID actorId, UUID ownerId);
}
