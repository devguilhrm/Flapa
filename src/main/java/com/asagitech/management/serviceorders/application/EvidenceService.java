package com.asagitech.management.serviceorders.application;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.platform.api.*;
import java.security.*;
import java.util.*;

public class EvidenceService {
  private final RevisionRepository repository;
  private final RevisionService revisions;
  private final TransactionRunner transactions;

  public EvidenceService(
      RevisionRepository repository, RevisionService revisions, TransactionRunner transactions) {
    this.repository = repository;
    this.revisions = revisions;
    this.transactions = transactions;
  }

  public RevisionDetails upload(
      String subject, UUID revisionId, UUID itemId, long version, EvidenceFile file) {
    if (file.content().length == 0
        || file.content().length > 10 * 1024 * 1024
        || file.name() == null
        || file.name().length() > 255) {
      throw new BusinessException(
          INVALID, "INVALID_FILE", "Arquivo deve ter até 10 MB e nome de até 255 caracteres.");
    }
    String hash;
    try {
      hash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(file.content()));
    } catch (NoSuchAlgorithmException error) {
      throw new IllegalStateException(error);
    }
    var verified =
        new EvidenceFile(
            file.id(), revisionId, itemId, file.name(), file.contentType(), hash, file.content());
    return transactions.execute(() -> {
      repository.lock(revisionId);
      var revision = revisions.get(subject, revisionId);
      if (repository.evidenceExists(file.id())) {
        var previous = repository.evidence(file.id());
        if (!previous.revisionId().equals(revisionId)
            || !previous.itemId().equals(itemId)
            || !previous.hash().equals(hash)) {
          throw new BusinessException(CONFLICT, "IDEMPOTENCY_CONFLICT", "Arquivo já utilizado.");
        }
        return revision;
      }
      if (!revision.status().equals("DRAFT") || revision.version() != version) {
        throw new BusinessException(CONFLICT, "VERSION_CONFLICT", "Revisão alterada ou selada.");
      }
      repository.addEvidence(revisionId, itemId, verified);
      repository.incrementVersion(revisionId);
      return revisions.get(subject, revisionId);
    });
  }

  public EvidenceFile download(String subject, UUID id) {
    var file = repository.evidence(id);
    revisions.get(subject, file.revisionId());
    return file;
  }
}
