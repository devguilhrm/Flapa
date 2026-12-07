package com.asagitech.management.scheduling.application;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.*;
import com.asagitech.management.scheduling.application.ScheduleRepository.Reservation;
import java.time.Instant;
import java.util.*;

public class ScheduleService {
  private final ScheduleRepository repository;
  private final AccessPolicy access;
  private final TransactionRunner transactions;
  private final com.asagitech.management.serviceorders.api.OrderScheduling orders;

  public ScheduleService(
      ScheduleRepository repository,
      AccessPolicy access,
      TransactionRunner transactions,
      com.asagitech.management.serviceorders.api.OrderScheduling orders) {
    this.repository = repository;
    this.access = access;
    this.transactions = transactions;
    this.orders = orders;
  }

  public Reservation reserve(
      String subject, UUID id, UUID equipment, UUID responsible, Instant start, Instant end) {
    if (!start.isBefore(end))
      throw new IllegalArgumentException("Fim deve ser posterior ao início.");
    return transactions.execute(
        () -> {
          UUID front = repository.lockEquipmentFront(equipment);
          access.requireWorkFront(access.actor(subject), front);
          access.requireWorkFront(responsible, front);
          var previous = repository.find(id, false);
          if (previous.isPresent()) {
            var row = previous.get();
            if (!row.equipmentId().equals(equipment)
                || !row.responsibleId().equals(responsible)
                || !row.startsAt().equals(start)
                || !row.endsAt().equals(end))
              throw new BusinessException(
                  CONFLICT, "IDEMPOTENCY_CONFLICT", "Reserva já utilizada.");
            return row;
          }
          var row =
              new Reservation(
                  id, equipment, front, responsible, start, end, "RESERVED", null, null, 1);
          row.toDomain();
          repository.insert(row);
          return row;
        });
  }

  public Reservation fulfill(String subject, UUID id, long version, UUID orderId) {
    return transactions.execute(
        () -> {
          var row = lock(subject, id);
          row.toDomain().requireVersion(version);
          var fulfilled = row.toDomain().fulfill();
          orders.requireExecuted(orderId, row.equipmentId(), row.workFrontId());
          repository.fulfill(fulfilled, orderId);
          return repository.find(id, false).orElseThrow();
        });
  }

  public Reservation cancel(String subject, UUID id, long version, String reason) {
    if (reason == null || reason.isBlank()) throw new IllegalArgumentException("Informe o motivo.");
    return transactions.execute(
        () -> {
          var row = lock(subject, id);
          if (row.status().equals("CANCELLED")
              && row.version() == version + 1
              && reason.strip().equals(row.cancellationReason())) return row;
          row.toDomain().requireVersion(version);
          var cancelled = row.toDomain().cancel(reason);
          repository.cancel(cancelled, reason.strip());
          return repository.find(id, false).orElseThrow();
        });
  }

  private Reservation lock(String subject, UUID id) {
    var row =
        repository
            .find(id, true)
            .orElseThrow(
                () ->
                    new BusinessException(
                        NOT_FOUND, "SCHEDULE_NOT_FOUND", "Reserva não encontrada."));
    access.requireWorkFront(access.actor(subject), row.workFrontId());
    return row;
  }

  public List<Reservation> list(
      String subject, UUID front, Instant from, Instant to, int limit, int offset) {
    if (!from.isBefore(to) || limit < 1 || limit > 100 || offset < 0)
      throw new IllegalArgumentException("Filtros inválidos.");
    access.requireWorkFront(access.actor(subject), front);
    return repository.list(front, from, to, limit, offset);
  }
}
