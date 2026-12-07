package com.asagitech.management.nonconformities.application;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.nonconformities.api.TreatmentCommands;
import com.asagitech.management.nonconformities.domain.TreatmentState;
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

  private Map<String, Object> lock(String subject, UUID id, long version) {
    repository.lock(id);
    var row = get(subject, id);
    if (((Number) row.get("versao")).longValue() != version)
      throw new BusinessException(CONFLICT, "VERSION_CONFLICT", "Não conformidade alterada.");
    return row;
  }

  @Override
  public Map<String, Object> assign(
      String subject, UUID id, long version, UUID responsible, Instant deadline) {
    return transactions.execute(() -> {
      var row = lock(subject, id, version);
      var next = TreatmentState.valueOf((String) row.get("situacao")).assign();
      access.requireWorkFront(responsible, (UUID) row.get("frente_trabalho_id"));
      if (deadline == null) throw new IllegalArgumentException("Informe o prazo.");
      repository.assign(id, responsible, deadline, next.name());
      repository.recordHistory(
          id, access.actor(subject), "ASSIGNED", "Responsável e prazo definidos.");
      return get(subject, id);
    });
  }

  @Override
  public Map<String, Object> submit(
      String subject, UUID id, long version, String description, Instant startedAt) {
    return transactions.execute(() -> {
      var row = lock(subject, id, version);
      var next = TreatmentState.valueOf((String) row.get("situacao")).submit();
      UUID actor = access.actor(subject);
      if (!actor.equals(row.get("responsavel_id")))
        throw new BusinessException(
            FORBIDDEN, "EXECUTOR_FORBIDDEN", "A intervenção pertence ao responsável atribuído.");
      Instant now = clock.instant();
      if (description == null
          || description.isBlank()
          || description.length() > 4000
          || startedAt == null
          || startedAt.isAfter(now))
        throw new IllegalArgumentException("Informe intervenção e início válidos.");
      UUID cycle = repository.submit(id, actor, description.strip(), startedAt, now, next.name());
      repository.recordHistory(id, actor, "SUBMITTED", description.strip());
      var result = new LinkedHashMap<>(get(subject, id));
      result.put("cycleId", cycle);
      return result;
    });
  }

  @Override
  public Map<String, Object> review(
      String subject, UUID id, long version, UUID cycle, boolean approved, String observation) {
    return transactions.execute(() -> {
      var row = lock(subject, id, version);
      var next = TreatmentState.valueOf((String) row.get("situacao")).review(approved);
      UUID actor = access.actor(subject);
      if (!repository.isCurrentCycle(id, cycle))
        throw new BusinessException(CONFLICT, "CYCLE_CONFLICT", "Ciclo inválido ou encerrado.");
      if (repository.executedBy(cycle, actor))
        throw new BusinessException(
            FORBIDDEN, "SELF_REVIEW_FORBIDDEN", "Outro usuário deve verificar a correção.");
      if (observation == null || observation.isBlank() || observation.length() > 4000)
        throw new IllegalArgumentException("Informe a observação.");
      repository.review(id, cycle, actor, approved, observation.strip(), next.name());
      repository.recordHistory(id, actor, approved ? "APPROVED" : "REJECTED", observation.strip());
      return get(subject, id);
    });
  }
}
