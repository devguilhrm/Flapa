package com.asagitech.management.fleet.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.fleet.domain.Equipment;
import com.asagitech.management.fleet.domain.Equipment.Availability;
import com.asagitech.management.fleet.domain.Equipment.Operation;
import com.asagitech.management.platform.api.*;
import java.time.Clock;
import java.util.*;

/** Autoriza o contexto e aplica cada intenção na mesma transação do histórico. */
public class EquipmentService {
  private final EquipmentRepository repository;
  private final AccessPolicy access;
  private final TransactionRunner transactions;
  private final Clock clock;

  public EquipmentService(
      EquipmentRepository repository,
      AccessPolicy access,
      TransactionRunner transactions,
      Clock clock) {
    this.repository = repository;
    this.access = access;
    this.transactions = transactions;
    this.clock = clock;
  }

  public Equipment create(String subject, UUID id, UUID model, UUID front, String fleet) {
    return create(subject, id, model, front, fleet, null);
  }

  public Equipment create(String subject, UUID id, UUID model, UUID front, String fleet,
      com.asagitech.management.fleet.domain.EquipmentIdentification identification) {
    return transactions.execute(
        () -> {
          UUID actor = access.actor(subject);
          access.requireManager(actor);
          access.requireWorkFront(actor, front);
          var desired = new Equipment(id, model, front, fleet, true, 1, identification);
          var previous = repository.find(id, true);
          if (previous.isPresent()) {
            var saved = previous.get();
            access.requireWorkFront(actor, saved.workFrontId());
            if (!saved.equals(desired))
              throw new BusinessException(
                  BusinessException.Kind.CONFLICT,
                  "IDEMPOTENCY_CONFLICT",
                  "Identificador já usado por outro equipamento.");
            return saved;
          }
          repository.insert(desired, actor, clock.instant());
          return desired;
        });
  }

  public Equipment get(String subject, UUID id) {
    return authorized(subject, id, false);
  }

  public List<Map<String, Object>> audit(String subject, UUID id) {
    get(subject, id);
    return repository.history(id);
  }

  public List<Map<String, Object>> references(String subject, String kind, int limit, int offset) {
    access.actor(subject);
    if (limit < 1 || limit > 100 || offset < 0)
      throw new IllegalArgumentException("Paginação inválida.");
    return repository.references(kind, limit, offset);
  }

  private Equipment authorized(String subject, UUID id, boolean lock) {
    UUID actor = access.actor(subject);
    if (lock) access.requireManager(actor);
    var equipment =
        repository
            .find(id, lock)
            .orElseThrow(
                () ->
                    new BusinessException(
                        BusinessException.Kind.NOT_FOUND,
                        "EQUIPMENT_NOT_FOUND",
                        "Equipamento não encontrado."));
    access.requireWorkFront(actor, equipment.workFrontId());
    return equipment;
  }

  public List<EquipmentRepository.Allocation> history(String subject, UUID id) {
    get(subject, id);
    UUID actor = access.actor(subject);
    return repository.allocations(id).stream()
        .filter(
            a -> {
              try {
                access.requireWorkFront(actor, a.workFrontId());
                return true;
              } catch (BusinessException error) {
                if (error.kind() == BusinessException.Kind.FORBIDDEN) return false;
                throw error;
              }
            })
        .toList();
  }

  public Equipment edit(String subject, UUID id, long version, UUID model, String fleet) {
    return edit(subject, id, version, model, fleet, null);
  }

  public Equipment edit(String subject, UUID id, long version, UUID model, String fleet,
      com.asagitech.management.fleet.domain.EquipmentIdentification identification) {
    return transactions.execute(
        () -> {
          var before = authorized(subject, id, true);
          var identity = identification == null ? before.identification() : identification;
          var desired = new Equipment(id, model, before.workFrontId(), fleet, true, version + 1,
              identity, before.availability(), before.operation());
          if (before.equals(desired) && repository.matches(id, before.version(), "EDITED", null))
            return before;
          before.requireVersion(version);
          var after = before.edit(model, fleet, identity);
          repository.save(before, after, access.actor(subject), "EDITED", null, clock.instant());
          return after;
        });
  }

  public Equipment transfer(String subject, UUID id, long version, UUID front, String reason) {
    return transactions.execute(
        () -> {
          var before = authorized(subject, id, true);
          UUID actor = access.actor(subject);
          access.requireWorkFront(actor, front);
          if (before.version() == version + 1
              && before.workFrontId().equals(front)
              && reason != null
              && repository.matches(id, before.version(), "TRANSFERRED", reason.strip())) return before;
          before.requireVersion(version);
          var after = before.transfer(front, reason);
          repository.save(before, after, actor, "TRANSFERRED", reason.strip(), clock.instant());
          return after;
        });
  }

  public Equipment deactivate(String subject, UUID id, long version, String reason) {
    return transactions.execute(
        () -> {
          var before = authorized(subject, id, true);
          if (!before.active()
              && before.version() == version + 1
              && reason != null
              && repository.matches(id, before.version(), "DEACTIVATED", reason.strip()))
            return before;
          before.requireVersion(version);
          var after = before.deactivate(reason);
          repository.save(
              before, after, access.actor(subject), "DEACTIVATED", reason.strip(), clock.instant());
          return after;
        });
  }

  public Equipment declareState(String subject, UUID id, long version,
      Availability availability, Operation operation, String reason) {
    return transactions.execute(() -> {
      var before = authorized(subject, id, true);
      var after = before.declareState(availability, operation, reason);
      String action = availability != null ? "AVAILABILITY_CHANGED" : "OPERATION_CHANGED";
      String justification = reason.strip();
      if (before.version() == version + 1 && before.availability() == after.availability()
          && before.operation() == after.operation()
          && repository.matches(id, before.version(), action, justification)) return before;
      before.requireVersion(version);
      repository.save(before, after, access.actor(subject), action, justification, clock.instant());
      return after;
    });
  }

  public Equipment reactivate(String subject, UUID id, long version, String reason) {
    return transactions.execute(() -> {
      var before = authorized(subject, id, true);
      if (before.active() && before.version() == version + 1 && reason != null
          && repository.matches(id, before.version(), "REACTIVATED", reason.strip()))
        return before;
      before.requireVersion(version);
      var after = before.reactivate(reason);
      repository.save(before, after, access.actor(subject), "REACTIVATED", reason.strip(), clock.instant());
      return after;
    });
  }
}
