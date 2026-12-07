package com.asagitech.management.serviceorders.application;

import java.util.UUID;

public record EvidenceFile(
    UUID id,
    UUID revisionId,
    UUID itemId,
    String name,
    String contentType,
    String hash,
    byte[] content) {}
