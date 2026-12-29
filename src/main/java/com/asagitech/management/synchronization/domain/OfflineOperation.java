package com.asagitech.management.synchronization.domain;

import com.asagitech.management.platform.api.BusinessException;
import java.util.Objects;
import java.util.UUID;

/** Envelope recebido imutável; o hash inclui tipo, payload e dependência do protocolo v1. */
public record OfflineOperation(
    UUID id, UUID deviceId, UUID dependencyId, String type, String payload, String hash) {
  public OfflineOperation {
    Objects.requireNonNull(id);
    Objects.requireNonNull(deviceId);
    Objects.requireNonNull(type);
    Objects.requireNonNull(payload);
    Objects.requireNonNull(hash);
  }

  public void requireSameContent(String previousHash) {
    if (!hash.equals(previousHash))
      throw new BusinessException(
          BusinessException.Kind.CONFLICT,
          "IDEMPOTENCY_CONFLICT",
          "Chave recebida com conteúdo diferente.");
  }

  public void requireDependency(boolean applied) {
    if (dependencyId != null && !applied)
      throw new BusinessException(
          BusinessException.Kind.CONFLICT,
          "DEPENDENCY_PENDING",
          "Aguarde a confirmação da operação anterior.");
  }
}
