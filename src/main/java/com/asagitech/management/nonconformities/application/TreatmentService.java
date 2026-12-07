package com.asagitech.management.nonconformities.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.nonconformities.api.TreatmentCommands;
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
  public Map<String, Object> get(String subject, UUID id) {
    var row = repository.get(id);
    access.requireWorkFront(access.actor(subject), (UUID) row.get("frente_trabalho_id"));
    return row;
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
    return transactions.execute(
        () -> {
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
      String subject, UUID id, long version, String description, Instant startedAt) {
    return transactions.execute(
        () -> {
          var row = lock(subject, id, version);
          UUID actor = access.actor(subject);
          Instant now = clock.instant();
          var next = row.submit(actor, description, startedAt, now);
          UUID cycle =
              repository.submit(id, actor, description.strip(), startedAt, now, next.name());
          repository.recordHistory(id, actor, "SUBMITTED", description.strip());
          var result = new LinkedHashMap<>(get(subject, id));
          result.put("cycleId", cycle);
          return result;
        });
  }

  @Override
  public Map<String, Object> review(
      String subject, UUID id, long version, UUID cycle, boolean approved, String observation) {
    return transactions.execute(
        () -> {
          var row = lock(subject, id, version);
          UUID actor = access.actor(subject);
          var next = row.review(repository.cycle(cycle), actor, approved, observation);
          repository.review(id, cycle, actor, approved, observation.strip(), next.name());
          repository.recordHistory(
              id, actor, approved ? "APPROVED" : "REJECTED", observation.strip());
          return get(subject, id);
        });
  }
}
