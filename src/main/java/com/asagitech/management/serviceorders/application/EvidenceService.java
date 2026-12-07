package com.asagitech.management.serviceorders.application;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.platform.api.*;
import com.asagitech.management.serviceorders.domain.Evidence;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.*;
import javax.imageio.ImageIO;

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
    var evidence =
        new Evidence(
            file.id(), revisionId, itemId, file.name(), file.contentType(), file.content());
    String mime = verifyImage(evidence.content());
    String hash = evidence.hash();
    var verified =
        new EvidenceFile(
            file.id(), revisionId, itemId, file.name(), mime, hash, evidence.content());
    return transactions.execute(
        () -> {
          repository.lock(revisionId);
          var revision = revisions.get(subject, revisionId);
          if (repository.evidenceExists(file.id())) {
            var previous = repository.evidence(file.id());
            if (!previous.revisionId().equals(revisionId)
                || !previous.itemId().equals(itemId)
                || !previous.hash().equals(hash)) {
              throw new BusinessException(
                  CONFLICT, "IDEMPOTENCY_CONFLICT", "Arquivo já utilizado.");
            }
            return revision;
          }
          revision.toDomain().requireEditable(version);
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

  // A validação atende todos os pontos de entrada, inclusive chamadas sem multipart HTTP.
  private String verifyImage(byte[] content) {
    try (var stream = ImageIO.createImageInputStream(new ByteArrayInputStream(content))) {
      var readers = ImageIO.getImageReaders(stream);
      if (!readers.hasNext()) throw invalidImage();
      var reader = readers.next();
      try {
        reader.setInput(stream);
        String format = reader.getFormatName().toLowerCase(Locale.ROOT);
        if (!Set.of("png", "jpeg").contains(format)
            || (long) reader.getWidth(0) * reader.getHeight(0) > 25_000_000) throw invalidImage();
        reader.read(0);
        return format.equals("png") ? "image/png" : "image/jpeg";
      } finally {
        reader.dispose();
      }
    } catch (IOException error) {
      throw invalidImage();
    }
  }

  private BusinessException invalidImage() {
    return new BusinessException(
        INVALID, "INVALID_IMAGE", "Envie uma imagem PNG ou JPEG válida de até 25 megapixels.");
  }
}
