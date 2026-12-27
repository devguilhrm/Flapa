package com.asagitech.management.serviceorders.api;

import com.asagitech.management.platform.api.CanonicalManifest;
import java.util.UUID;

/**
 * Leitura preservada da execução para emissão documental; autorização no caso de uso consumidor.
 */
public interface DocumentSource {
  record Snapshot(
      UUID revisionId,
      UUID orderId,
      UUID workFrontId,
      UUID ownerId,
      CanonicalManifest manifest,
      boolean confirmed) {}

  Snapshot source(UUID revisionId);
}
