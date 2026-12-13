package com.asagitech.management.documents.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.BusinessException;
import java.security.*;
import java.util.*;

public class ReportService {

  private static final String TEMPLATE = "service-order-v1";
  private final ReportRepository repository;
  private final ReportRenderer renderer;
  private final AccessPolicy access;

  public ReportService(ReportRepository repository, ReportRenderer renderer, AccessPolicy access) {
    this.repository = repository;
    this.renderer = renderer;
    this.access = access;
  }

  public ReportRepository.Report generate(String subject, UUID revisionId) {
    var source = repository.source(revisionId);
    authorize(subject, source);
    if (!source.confirmed())
      throw new BusinessException(
          BusinessException.Kind.INVALID,
          "CONFIRMATION_REQUIRED",
          "Confirme a revisão antes de emitir o relatório.");
    var existing = repository.findForRevision(revisionId, TEMPLATE);
    if (existing.isPresent()) return existing.get();
    byte[] bytes = renderer.render(source);
    try {
      String hash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
      return repository.save(
          new ReportRepository.Report(UUID.randomUUID(), revisionId, TEMPLATE, hash, bytes));
    } catch (NoSuchAlgorithmException error) {
      throw new IllegalStateException(error);
    }
  }

  public ReportRepository.Report download(String subject, UUID id) {
    var report = repository.find(id);
    authorize(subject, repository.source(report.revisionId()));
    return report;
  }

  private void authorize(
      String subject, com.asagitech.management.serviceorders.api.DocumentSource.Snapshot source) {
    UUID actor = access.actor(subject);
    access.requireWorkFront(actor, source.workFrontId());
    access.requireOwnership(actor, source.ownerId());
  }
}
