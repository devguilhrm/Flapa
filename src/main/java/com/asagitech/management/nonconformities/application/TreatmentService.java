package com.asagitech.management.nonconformities.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.nonconformities.api.TreatmentCommands;
import com.asagitech.management.nonconformities.api.TreatmentFilter;
import com.asagitech.management.nonconformities.domain.Nonconformity;
import com.asagitech.management.platform.api.*;
import java.time.*;
import java.util.*;

public class TreatmentService implements TreatmentCommands {
  private final TreatmentRepository repository;
  private final AccessPolicy access;
  private final TransactionRunner transactions;
  private final Clock clock;

  public TreatmentService(
      TreatmentRepository repository,
      AccessPolicy access,
      TransactionRunner transactions,
      Clock clock) {
    this.repository = repository;
    this.access = access;
    this.transactions = transactions;
    this.clock = clock;
  }

  @Override
  public List<Map<String, Object>> list(
      String subject, UUID front, TreatmentFilter filter, int limit, int offset) {
    access.requireWorkFront(access.actor(subject), front);
    if (limit < 1 || limit > 100 || offset < 0)
      throw new IllegalArgumentException("Paginação inválida.");
    validate(filter);
    return repository.list(front, filter, limit, offset);
  }

  private void validate(TreatmentFilter filter) {
    if (filter.status() != null)
      com.asagitech.management.nonconformities.domain.TreatmentState.valueOf(filter.status());
    if (filter.severity() != null
        && !Set.of("LOW", "MEDIUM", "HIGH", "CRITICAL").contains(filter.severity()))
      throw new IllegalArgumentException("Criticidade inválida.");
    if (filter.from() != null && filter.to() != null && !filter.from().isBefore(filter.to()))
      throw new IllegalArgumentException("Período inválido.");
  }

  @Override
  public long count(String subject, UUID front, TreatmentFilter filter) {
    access.requireWorkFront(access.actor(subject), front);
    validate(filter);
    return repository.count(front, filter);
  }

  @Override
  public Map<String, Object> get(String subject, UUID id) {
    var row = repository.get(id);
    access.requireWorkFront(access.actor(subject), (UUID) row.get("frente_trabalho_id"));
    if (row.get("reinspections") instanceof List<?> links) {
      var visible = new ArrayList<Object>();
      for (var link : links) {
        var values = (Map<?, ?>) link;
        try {
          access.requireWorkFront(access.actor(subject), (UUID) values.get("workFrontId"));
          visible.add(link);
        } catch (BusinessException e) {
          if (e.kind() != BusinessException.Kind.FORBIDDEN) throw e;
        }
      }
      row.put("reinspections", visible);
    }
    return row;
  }

  @Override
  public List<Map<String, Object>> reinspectionCandidates(
      String subject, UUID id, int limit, int offset) {
    access.requireManager(access.actor(subject));
    get(subject, id);
    if (limit < 1 || limit > 100 || offset < 0)
      throw new IllegalArgumentException("Paginação inválida.");
    return repository.reinspectionCandidates(id, access.actor(subject), limit, offset);
  }

  @Override
  public Map<String, Object> linkReinspection(
      String subject, UUID id, long version, UUID revision) {
    return transactions.execute(() -> {
      UUID actor = access.actor(subject);
      access.requireManager(actor);
      repository.lock(id);
      var row = repository.load(id);
      access.requireWorkFront(actor, row.workFrontId());
      if (repository.reinspectionLinked(id, revision)) return get(subject, id);
      row.requireVersion(version);
      if (Set.of("COMPLETED", "CANCELLED").contains(row.state().name()))
        throw new BusinessException(
            BusinessException.Kind.CONFLICT, "NONCONFORMITY_CLOSED", "NC encerrada.");
      var candidate =
          repository
              .eligibleReinspection(id, revision, actor)
              .orElseThrow(() ->
                  new BusinessException(
                      BusinessException.Kind.INVALID,
                      "INVALID_REINSPECTION",
                      "Selecione outra inspeção concluída e confirmada, conforme no mesmo"
                          + " equipamento e item."));
      repository.linkReinspection(id, (UUID) candidate.get("responseId"), actor, clock.instant());
      repository.recordHistory(
          id,
          actor,
          "REINSPECTION_LINKED",
          "Reinspeção conforme vinculada; verificação independente continua necessária.");
      return get(subject, id);
    });
  }

  private Nonconformity lock(String subject, UUID id, long version) {
    repository.lock(id);
    var model = repository.load(id);
    access.requireWorkFront(access.actor(subject), model.workFrontId());
    model.requireVersion(version);
    return model;
  }

  @Override
  public Map<String, Object> assign(
      String subject, UUID id, long version, UUID responsible, Instant deadline) {
    return transactions.execute(() -> {
      access.requireManager(access.actor(subject));
      var row = lock(subject, id, version);
      var next = row.assign(deadline);
      access.requireWorkFront(responsible, row.workFrontId());
      repository.assign(id, responsible, deadline, next.name());
      repository.recordHistory(
          id, access.actor(subject), "ASSIGNED", "Responsável e prazo definidos.");
      return get(subject, id);
    });
  }

  @Override
  public Map<String, Object> submit(
      String subject,
      UUID id,
      long version,
      String description,
      Instant startedAt,
      String absenceReason,
      CorrectionFile file) {
    var verified = verify(file);
    return transactions.execute(() -> {
      var row = lock(subject, id, version);
      UUID actor = access.actor(subject);
      Instant now = clock.instant();
      var next = row.submit(actor, description, startedAt, now, verified != null, absenceReason);
      UUID cycle =
          repository.submit(
              id,
              actor,
              description.strip(),
              startedAt,
              now,
              next.name(),
              absenceReason == null ? null : absenceReason.strip(),
              verified);
      repository.recordHistory(id, actor, "SUBMITTED", description.strip());
      var result = new LinkedHashMap<>(get(subject, id));
      result.put("cycleId", cycle);
      return result;
    });
  }

  private CorrectionFile verify(CorrectionFile file) {
    if (file == null) return null;
    if (file.id() == null
        || file.name() == null
        || file.name().isBlank()
        || file.name().length() > 255)
      throw new IllegalArgumentException(
          "Informe identificação e nome de até 255 caracteres para a foto.");
    String mime = ImageVerification.mediaType(file.content());
    try {
      String hash =
          HexFormat.of()
              .formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(file.content()));
      return new CorrectionFile(file.id(), file.name(), mime, hash, file.content());
    } catch (java.security.NoSuchAlgorithmException error) {
      throw new IllegalStateException(error);
    }
  }

  @Override
  public CorrectionFile evidence(String subject, UUID id, UUID file) {
    get(subject, id);
    return repository.evidence(id, file);
  }

  @Override
  public Map<String, Object> review(
      String subject, UUID id, long version, UUID cycle, boolean approved, String observation) {
    return transactions.execute(() -> {
      access.requireManager(access.actor(subject));
      var row = lock(subject, id, version);
      UUID actor = access.actor(subject);
      var next = row.review(repository.cycle(cycle), actor, approved, observation);
      repository.review(id, cycle, actor, approved, observation.strip(), next.name());
      repository.recordHistory(id, actor, approved ? "APPROVED" : "REJECTED", observation.strip());
      return get(subject, id);
    });
  }
}
