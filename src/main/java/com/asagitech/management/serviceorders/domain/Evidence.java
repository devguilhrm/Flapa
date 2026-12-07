package com.asagitech.management.serviceorders.domain;

import com.asagitech.management.platform.api.BusinessException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Objects;
import java.util.UUID;

/** Conteúdo imutável de uma evidência com um único alvo (revisão e item). */
public record Evidence(
    UUID id, UUID revisionId, UUID itemId, String name, String contentType, byte[] content) {
  public Evidence {
    Objects.requireNonNull(id);
    Objects.requireNonNull(revisionId);
    Objects.requireNonNull(itemId);
    if (content == null
        || content.length == 0
        || content.length > 10 * 1024 * 1024
        || name == null
        || name.length() > 255)
      throw new BusinessException(
          BusinessException.Kind.INVALID,
          "INVALID_FILE",
          "Arquivo deve ter até 10 MB e nome de até 255 caracteres.");
    content = content.clone();
  }

  @Override
  public byte[] content() {
    return content.clone();
  }

  public String hash() {
    try {
      return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(content));
    } catch (NoSuchAlgorithmException error) {
      throw new IllegalStateException(error);
    }
  }
}
