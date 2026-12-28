package com.asagitech.management.documents.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.BusinessException;
import com.asagitech.management.platform.api.EventOutbox;
import com.asagitech.management.platform.api.TransactionRunner;
import java.security.*;
import java.util.*;

public class ReportService {

  private static final String TEMPLATE = "service-order-v1";
  private final ReportRepository repository;
  private final ReportRenderer renderer;
  private final AccessPolicy access;
  private final TransactionRunner transactions;
  private final EventOutbox outbox;

  public ReportService(
      ReportRepository repository,
      ReportRenderer renderer,
      AccessPolicy access,
      TransactionRunner transactions,
      EventOutbox outbox) {
    this.repository = repository;
    this.renderer = renderer;
    this.access = access;
    this.transactions = transactions;
    this.outbox = outbox;
  }

  public ReportRepository.Report generate(String subject, UUID revisionId) {
    return transactions.execute(
        () -> {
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
            String hash =
                HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
            var proposed =
                new ReportRepository.Report(UUID.randomUUID(), revisionId, TEMPLATE, hash, bytes);
            var saved = repository.save(proposed);
            if (saved.id().equals(proposed.id())) {
              var recipients = new LinkedHashSet<>(access.managersOf(source.workFrontId()));
              recipients.add(source.ownerId());
              outbox.append(
                  saved.id(),
                  1,
                  access.actor(subject),
                  "REPORT_AVAILABLE",
                  Map.of(
                      "orderId", source.orderId(),
                      "revisionId", source.revisionId(),
                      "workFrontId", source.workFrontId(),
                      "recipientIds", recipients,
                      "reason", "Documento da revisão disponível para consulta."));
            }
            return saved;
          } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException(error);
          }
        });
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
