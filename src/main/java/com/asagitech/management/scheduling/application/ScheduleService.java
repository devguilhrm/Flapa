package com.asagitech.management.scheduling.application;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.checklists.api.ChecklistDefinition;
import com.asagitech.management.documents.api.RevisionReports;
import com.asagitech.management.fleet.api.EquipmentAccess;
import com.asagitech.management.nonconformities.api.TreatmentCommands;
import com.asagitech.management.platform.api.*;
import com.asagitech.management.scheduling.application.ScheduleRepository.Reservation;
import com.asagitech.management.serviceorders.api.OrderScheduling;
import com.asagitech.management.serviceorders.api.ScheduledOrders;
import java.time.Instant;
import java.util.*;

public class ScheduleService {

  private final ScheduleRepository repository;
  private final AccessPolicy access;
  private final TransactionRunner transactions;
  private final OrderScheduling orders;
  private final RevisionReports reports;
  private final EquipmentAccess fleet;
  private final ChecklistDefinition checklists;
  private final TreatmentCommands nonconformities;
  private final ScheduleChanges changes;
  private final ScheduledOrders scheduledOrders;

  public ScheduleService(
      ScheduleRepository repository,
      AccessPolicy access,
      TransactionRunner transactions,
      OrderScheduling orders,
      RevisionReports reports,
      EquipmentAccess fleet,
      ChecklistDefinition checklists,
      TreatmentCommands nonconformities,
      ScheduleChanges changes,
      ScheduledOrders scheduledOrders) {
    this.repository = repository;
    this.access = access;
    this.transactions = transactions;
    this.orders = orders;
    this.reports = reports;
    this.fleet = fleet;
    this.checklists = checklists;
    this.nonconformities = nonconformities;
    this.changes = changes;
    this.scheduledOrders = scheduledOrders;
  }

  public Reservation reserve(
      String subject,
      UUID id,
      UUID equipment,
      UUID responsible,
      Instant start,
      Instant end,
      UUID checklistVersion,
      String operator,
      UUID nonconformityId) {
    if (!start.isBefore(end))
      throw new IllegalArgumentException("Fim deve ser posterior ao início.");
    return transactions.execute(() -> {
      UUID actor = access.actor(subject);
      access.requireManager(actor);
      var equipmentContext = fleet.lockActive(equipment);
      UUID front = equipmentContext.workFrontId();
      access.requireWorkFront(actor, front);
      access.requireWorkFront(responsible, front);
      var previous = repository.find(id, false);
      if (previous.isPresent()) {
        var row = previous.get();
        if (!row.equipmentId().equals(equipment)
            || !row.responsibleId().equals(responsible)
            || !row.startsAt().equals(start)
            || !row.endsAt().equals(end)
            || !Objects.equals(row.context().checklistVersionId(), checklistVersion)
            || !Objects.equals(row.context().operator(), operator == null ? "" : operator.strip())
            || !Objects.equals(row.context().nonconformityId(), nonconformityId))
          throw new BusinessException(CONFLICT, "IDEMPOTENCY_CONFLICT", "Reserva já utilizada.");
        return row;
      }
      if (checklistVersion != null
          && !checklists.eligible(checklistVersion, equipmentContext.categoryId()))
        throw new BusinessException(
            INVALID,
            "CHECKLIST_INELIGIBLE",
            "Selecione um checklist publicado compatível com o equipamento.");
      if (operator != null && operator.length() > 160)
        throw new IllegalArgumentException("Nome do operador excede 160 caracteres.");
      if (nonconformityId != null
          && !equipment.equals(nonconformities.get(subject, nonconformityId).get("equipmentId")))
        throw new BusinessException(
            INVALID, "NONCONFORMITY_INCOMPATIBLE", "A NC pertence a outro equipamento.");
      var row =
          new Reservation(
              id,
              equipment,
              front,
              responsible,
              start,
              end,
              "RESERVED",
              null,
              null,
              1,
              null,
              new ScheduleRepository.Context(
                  null,
                  null,
                  null,
                  null,
                  null,
                  checklistVersion,
                  null,
                  operator == null ? "" : operator.strip(),
                  nonconformityId,
                  null));
      row.toDomain();
      repository.insert(row);
      return changes.record(id, actor, 1, "RESERVED", "Inspeção programada.");
    });
  }

  public Reservation fulfill(String subject, UUID id, long version, UUID orderId) {
    return transactions.execute(() -> {
      var row = lock(subject, id);
      UUID actor = access.actor(subject);
      access.requireOwnership(actor, row.responsibleId());
      if (row.status().equals("FULFILLED")
          && row.version() == version + 1
          && Objects.equals(row.orderId(), orderId)) return row;
      row.toDomain().requireVersion(version);
      repository
          .execution(id)
          .ifPresent(execution -> {
            if (!execution.orderId().equals(orderId))
              throw new BusinessException(
                  CONFLICT,
                  "SCHEDULE_ORDER_INCOMPATIBLE",
                  "Atenda com a inspeção iniciada nesta programação.");
          });
      var fulfilled = row.toDomain().fulfill();
      UUID revision =
          orders.requireExecuted(
              orderId,
              row.equipmentId(),
              row.workFrontId(),
              row.responsibleId(),
              row.context().checklistVersionId());
      UUID report = reports.requireAvailable(revision);
      repository.fulfill(fulfilled, orderId, report);
      return changes.record(
          id, actor, fulfilled.version(), "FULFILLED", "Inspeção concluída com PDF emitido.");
    });
  }

  public Reservation cancel(String subject, UUID id, long version, String reason) {
    if (reason == null || reason.isBlank()) throw new IllegalArgumentException("Informe o motivo.");
    return transactions.execute(() -> {
      UUID actor = access.actor(subject);
      access.requireManager(actor);
      var row = lock(subject, id);
      repository
          .execution(id)
          .ifPresent(execution -> {
            if (!scheduledOrders.isCancelled(subject, execution.orderId()))
              throw new BusinessException(
                  CONFLICT,
                  "SCHEDULE_STARTED",
                  "Cancele a ordem de serviço iniciada antes de cancelar a programação.");
          });
      if (row.status().equals("CANCELLED")
          && row.version() == version + 1
          && reason.strip().equals(row.cancellationReason())) return row;
      row.toDomain().requireVersion(version);
      var cancelled = row.toDomain().cancel(reason);
      if (row.cancellationRequest() != null && row.cancellationRequest().state().equals("PENDING"))
        repository.decideCancellation(
            cancelled, row.cancellationRequest().id(), actor, true, reason.strip());
      else repository.cancel(cancelled, reason.strip());
      return changes.record(id, actor, cancelled.version(), "CANCELLED", reason.strip());
    });
  }

  private Reservation lock(String subject, UUID id) {
    var row =
        repository
            .find(id, true)
            .orElseThrow(() ->
                new BusinessException(NOT_FOUND, "SCHEDULE_NOT_FOUND", "Reserva não encontrada."));
    access.requireWorkFront(access.actor(subject), row.workFrontId());
    return row;
  }

  public Reservation restore(String subject, UUID id, long version, String reason) {
    requireReason(reason);
    return transactions.execute(() -> {
      UUID actor = access.actor(subject);
      access.requireManager(actor);
      var row = lock(subject, id);
      requireNotStarted(id);
      if (row.status().equals("RESERVED")
          && row.version() == version + 1
          && repository.matchesChange(id, version + 1, "RESTORED", reason.strip())) return row;
      row.toDomain().requireVersion(version);
      var equipment = fleet.lockActive(row.equipmentId());
      if (!equipment.workFrontId().equals(row.workFrontId()))
        throw new BusinessException(
            CONFLICT,
            "SCHEDULE_FRONT_CHANGED",
            "O equipamento mudou de frente. Crie uma nova programação.");
      access.requireWorkFront(row.responsibleId(), row.workFrontId());
      var restored = row.toDomain().restore();
      repository.restore(restored);
      return changes.record(id, actor, restored.version(), "RESTORED", reason.strip());
    });
  }

  public Reservation get(String subject, UUID id) {
    var row =
        repository
            .find(id, false)
            .orElseThrow(() ->
                new BusinessException(NOT_FOUND, "SCHEDULE_NOT_FOUND", "Reserva não encontrada."));
    UUID actor = access.actor(subject);
    access.requireWorkFront(actor, row.workFrontId());
    if (!access.manages(actor) && !actor.equals(row.responsibleId()))
      throw new BusinessException(
          FORBIDDEN, "SCHEDULE_FORBIDDEN", "A programação pertence a outro responsável.");
    return row;
  }

  public List<ScheduleRepository.HistoryEvent> history(String subject, UUID id) {
    get(subject, id);
    return repository.history(id);
  }

  public Reservation reschedule(
      String subject,
      UUID id,
      long version,
      UUID responsible,
      Instant start,
      Instant end,
      String reason,
      ScheduleExecution requested) {
    requireReason(reason);
    return transactions.execute(() -> {
      UUID actor = access.actor(subject);
      access.requireManager(actor);
      var row =
          repository
              .lockForChange(id, requested == null ? null : requested.equipmentId())
              .orElseThrow(() ->
                  new BusinessException(
                      NOT_FOUND, "SCHEDULE_NOT_FOUND", "Reserva não encontrada."));
      access.requireWorkFront(actor, row.workFrontId());
      requireNotStarted(id);
      access.requireWorkFront(responsible, row.workFrontId());
      var current =
          new ScheduleExecution(
              row.equipmentId(), row.context().checklistVersionId(), row.context().operator());
      var execution = requested == null ? current : requested;
      if (row.version() == version + 1
          && execution.equals(current)
          && row.responsibleId().equals(responsible)
          && row.startsAt().equals(start)
          && row.endsAt().equals(end)
          && repository.matchesChange(id, version + 1, "RESCHEDULED", reason.strip())) return row;
      row.toDomain().requireVersion(version);
      var machine = fleet.lockActive(execution.equipmentId());
      if (!row.workFrontId().equals(machine.workFrontId()))
        throw new BusinessException(
            CONFLICT,
            "SCHEDULE_FRONT_CHANGED",
            "Selecione um equipamento da frente da programação.");
      if (row.context().nonconformityId() != null
          && !execution.equipmentId().equals(current.equipmentId()))
        throw new BusinessException(
            INVALID,
            "NONCONFORMITY_INCOMPATIBLE",
            "A NC da programação pertence ao equipamento original.");
      if (execution.checklistVersionId() != null
          && !checklists.eligible(execution.checklistVersionId(), machine.categoryId()))
        throw new BusinessException(
            INVALID,
            "CHECKLIST_INELIGIBLE",
            "Selecione um checklist publicado compatível com o equipamento.");
      var changed = row.toDomain().reschedule(execution.equipmentId(), start, end);
      repository.reschedule(changed, responsible, execution);
      return changes.record(id, actor, changed.version(), "RESCHEDULED", reason.strip());
    });
  }

  public Reservation requestCancellation(
      String subject, UUID id, UUID requestId, long version, String reason) {
    requireReason(reason);
    return transactions.execute(() -> {
      var row = lock(subject, id);
      UUID actor = access.actor(subject);
      if (!actor.equals(row.responsibleId()))
        throw new BusinessException(
            FORBIDDEN, "EXECUTOR_FORBIDDEN", "Somente o responsável pode solicitar cancelamento.");
      var existing = repository.request(requestId, id);
      if (existing.isPresent()) {
        if (existing.get().requestedBy().equals(actor)
            && existing.get().reason().equals(reason.strip())
            && repository.matchesChange(id, version + 1, "CANCELLATION_REQUESTED", reason.strip()))
          return row;
        throw new BusinessException(
            CONFLICT, "IDEMPOTENCY_CONFLICT", "Solicitação já utilizada com outro conteúdo.");
      }
      row.toDomain().requireVersion(version);
      var changed = row.toDomain().requestCancellation();
      requireNotStarted(id);
      repository.requestCancellation(id, requestId, actor, reason.strip(), changed.version());
      return changes.record(id, actor, changed.version(), "CANCELLATION_REQUESTED", reason.strip());
    });
  }

  public Reservation decideCancellation(
      String subject, UUID id, UUID requestId, long version, boolean approved, String reason) {
    requireReason(reason);
    return transactions.execute(() -> {
      UUID actor = access.actor(subject);
      access.requireManager(actor);
      var row = lock(subject, id);
      var request =
          repository
              .request(requestId, id)
              .orElseThrow(() ->
                  new BusinessException(
                      NOT_FOUND, "CANCELLATION_REQUEST_NOT_FOUND", "Solicitação não encontrada."));
      String action = approved ? "CANCELLATION_APPROVED" : "CANCELLATION_REJECTED";
      if (!request.state().equals("PENDING")) {
        if (Objects.equals(request.decidedBy(), actor)
            && Objects.equals(request.decisionReason(), reason.strip())
            && request.state().equals(approved ? "APPROVED" : "REJECTED")
            && repository.matchesChange(id, version + 1, action, reason.strip())) return row;
        throw new BusinessException(
            CONFLICT, "CANCELLATION_ALREADY_DECIDED", "A solicitação já foi decidida.");
      }
      row.toDomain().requireVersion(version);
      var changed = row.toDomain().decideCancellation(approved, reason.strip());
      requireNotStarted(id);
      repository.decideCancellation(changed, requestId, actor, approved, reason.strip());
      return changes.record(id, actor, changed.version(), action, reason.strip());
    });
  }

  private void requireReason(String reason) {
    if (reason == null || reason.isBlank() || reason.length() > 4000)
      throw new IllegalArgumentException("Informe um motivo de até 4000 caracteres.");
  }

  public Optional<ScheduleRepository.Execution> execution(String subject, UUID id) {
    get(subject, id);
    return repository.execution(id);
  }

  public ScheduleRepository.Execution start(String subject, UUID id, long version, UUID checklist) {
    return transactions.execute(() -> {
      var row = lock(subject, id);
      UUID actor = access.actor(subject);
      if (!actor.equals(row.responsibleId()))
        throw new BusinessException(
            FORBIDDEN,
            "EXECUTOR_FORBIDDEN",
            "Somente o responsável da programação pode iniciá-la.");
      var previous = repository.execution(id);
      if (previous.isPresent()) {
        var execution = previous.get();
        if (execution.actorId().equals(actor)
            && execution.checklistVersionId().equals(checklist)
            && (execution.baseVersion() == version || row.version() == version)) return execution;
        throw new BusinessException(
            CONFLICT,
            "IDEMPOTENCY_CONFLICT",
            "A programação já possui execução com outro conteúdo.");
      }
      row.toDomain().requireVersion(version);
      var started = row.toDomain().start();
      if (row.context().checklistVersionId() != null
          && !row.context().checklistVersionId().equals(checklist))
        throw new BusinessException(
            INVALID, "CHECKLIST_INCOMPATIBLE", "Use o checklist definido na programação.");
      var equipment = fleet.lockActive(row.equipmentId());
      if (!equipment.workFrontId().equals(row.workFrontId()))
        throw new BusinessException(
            CONFLICT,
            "SCHEDULE_FRONT_CHANGED",
            "O equipamento mudou de frente. Solicite reprogramação.");
      if (!checklists.eligible(checklist, equipment.categoryId()))
        throw new BusinessException(
            INVALID, "CHECKLIST_INELIGIBLE", "Selecione um checklist publicado compatível.");
      var opened = scheduledOrders.start(subject, row.equipmentId(), row.workFrontId(), checklist);
      var execution =
          new ScheduleRepository.Execution(
              opened.orderId(), opened.revisionId(), checklist, actor, version);
      repository.start(id, execution);
      changes.record(
          id, actor, started.version(), "STARTED", "Inspeção iniciada pela programação.");
      return execution;
    });
  }

  private void requireNotStarted(UUID id) {
    if (repository.execution(id).isPresent())
      throw new BusinessException(
          CONFLICT,
          "SCHEDULE_STARTED",
          "A programação já possui inspeção iniciada. Trate a ordem de serviço.");
  }

  public List<Reservation> list(
      String subject,
      UUID front,
      Instant from,
      Instant to,
      UUID responsible,
      int limit,
      int offset) {
    if (!from.isBefore(to) || limit < 1 || limit > 100 || offset < 0)
      throw new IllegalArgumentException("Filtros inválidos.");
    UUID actor = access.actor(subject);
    access.requireWorkFront(actor, front);
    if (!access.manages(actor)) {
      if (responsible != null && !responsible.equals(actor))
        throw new BusinessException(
            FORBIDDEN, "SCHEDULE_FORBIDDEN", "Consulte sua própria agenda.");
      responsible = actor;
    }
    return repository.list(front, from, to, responsible, limit, offset);
  }
}
