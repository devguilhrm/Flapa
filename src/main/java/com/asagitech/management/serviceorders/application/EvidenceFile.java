package com.asagitech.management.serviceorders.application;

import java.util.UUID;

public record EvidenceFile(
    UUID id,
    UUID revisionId,
    UUID itemId,
    String name,
    String contentType,
    String hash,
    byte[] content) {
  public EvidenceFile {
    content = content.clone();
  }

  @Override
  public byte[] content() {
    return content.clone();
  }
}
