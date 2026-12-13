package com.asagitech.management.serviceorders.application;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.access.api.AccessPolicy;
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
  private final AccessPolicy access;

  public EvidenceService(
      RevisionRepository repository,
      RevisionService revisions,
      TransactionRunner transactions,
      AccessPolicy access) {
    this.repository = repository;
    this.revisions = revisions;
    this.transactions = transactions;
    this.access = access;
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
        if (repository.evidenceRemoval(file.id()).isPresent())
          throw new BusinessException(
              CONFLICT,
              "EVIDENCE_REMOVED",
              "A evidência foi retirada. Use uma nova identidade para outro envio.");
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
    if (repository.evidenceRemoval(id).isPresent())
      throw new BusinessException(
          NOT_FOUND, "EVIDENCE_NOT_FOUND", "Evidência retirada do rascunho.");
    return file;
  }

  /** Versão recebida por este comando; replay não incorpora alterações posteriores. */
  public record RemovalResult(UUID revisionId, long version) {}

  public RemovalResult remove(
      String subject, UUID revisionId, UUID evidenceId, long version, String reason) {
    if (reason == null || reason.isBlank() || reason.length() > 4000)
      throw new IllegalArgumentException("Informe um motivo de até 4000 caracteres.");
    return transactions.execute(() -> {
      repository.lock(revisionId);
      var revision = revisions.get(subject, revisionId);
      var file = repository.evidence(evidenceId);
      if (!revisionId.equals(file.revisionId()))
        throw new BusinessException(
            NOT_FOUND, "EVIDENCE_NOT_FOUND", "Evidência não encontrada nesta revisão.");
      UUID actor = access.actor(subject);
      var previous = repository.evidenceRemoval(evidenceId);
      var command = new RevisionRepository.EvidenceRemoval(actor, version, reason.strip());
      if (previous.isPresent()) {
        if (previous.get().equals(command)) return new RemovalResult(revisionId, version + 1);
        throw new BusinessException(
            CONFLICT, "IDEMPOTENCY_CONFLICT", "A evidência já foi retirada por outro comando.");
      }
      revision.toDomain().requireEditable(version);
      repository.removeEvidence(evidenceId, actor, version, reason.strip());
      return new RemovalResult(revisionId, version + 1);
    });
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
