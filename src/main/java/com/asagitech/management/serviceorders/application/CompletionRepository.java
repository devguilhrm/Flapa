package com.asagitech.management.serviceorders.application;

import com.asagitech.management.platform.api.CanonicalManifest;
import java.util.*;

public interface CompletionRepository {
  record Finding(
      UUID id,
      UUID itemId,
      UUID componentId,
      UUID defectTypeId,
      String severity,
      String description) {}

  CanonicalManifest seal(UUID revisionId, UUID actorId, List<Finding> findings);

  boolean matchesSeal(UUID revisionId, UUID actorId, List<Finding> findings);

  void confirm(UUID revisionId, UUID actorId, String hash, String intention);
}
