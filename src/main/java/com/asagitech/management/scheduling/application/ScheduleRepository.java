package com.asagitech.management.scheduling.application;

import java.time.Instant;
import java.util.*;

public interface ScheduleRepository {
  record Execution(
      UUID orderId, UUID revisionId, UUID checklistVersionId, UUID actorId, long baseVersion) {}

  Optional<Execution> execution(UUID id);

  void start(UUID id, Execution execution);

  record Reservation(
      UUID id,
      UUID equipmentId,
      UUID workFrontId,
      UUID responsibleId,
      Instant startsAt,
      Instant endsAt,
      String status,
      UUID orderId,
      String cancellationReason,
      long version,
      CancellationRequest cancellationRequest,
      Context context) {
    public Reservation(
        UUID id,
        UUID equipmentId,
        UUID workFrontId,
        UUID responsibleId,
        Instant startsAt,
        Instant endsAt,
        String status,
        UUID orderId,
        String cancellationReason,
        long version) {
      this(
          id,
          equipmentId,
          workFrontId,
          responsibleId,
          startsAt,
          endsAt,
          status,
          orderId,
          cancellationReason,
          version,
          null,
          null);
    }

    public com.asagitech.management.scheduling.domain.Reservation toDomain() {
      return new com.asagitech.management.scheduling.domain.Reservation(
          id, equipmentId, workFrontId, startsAt, endsAt, status, version);
    }
  }

  record Context(
      String fleetNumber,
      String equipmentName,
      String categoryName,
      String responsibleName,
      String workFrontName,
      UUID checklistVersionId,
      String checklistName,
      String operator,
      UUID nonconformityId,
      UUID reportId) {}

  record CancellationRequest(
      UUID id,
      UUID requestedBy,
      String reason,
      String state,
      UUID decidedBy,
      String decisionReason,
      Instant requestedAt,
      Instant decidedAt) {}

  record HistoryEvent(
      UUID id,
      UUID actorId,
      String actorName,
      String action,
      String reason,
      long version,
      Instant occurredAt,
      Snapshot snapshot) {}

  record Snapshot(
      UUID equipmentId,
      UUID workFrontId,
      UUID responsibleId,
      Instant startsAt,
      Instant endsAt,
      String status,
      UUID checklistVersionId,
      String operator) {}

  void reschedule(
      com.asagitech.management.scheduling.domain.Reservation reservation,
      UUID responsible,
      ScheduleExecution execution);

  Optional<Reservation> lockForChange(UUID id, UUID replacementEquipment);

  void recordChange(UUID id, UUID actor, long version, String action, String reason);

  boolean matchesChange(UUID id, long version, String action, String reason);

  List<HistoryEvent> history(UUID id);

  void requestCancellation(UUID id, UUID requestId, UUID actor, String reason, long version);

  Optional<CancellationRequest> request(UUID id, UUID scheduleId);

  void decideCancellation(
      com.asagitech.management.scheduling.domain.Reservation reservation,
      UUID requestId,
      UUID actor,
      boolean approved,
      String reason);

  Optional<Reservation> find(UUID id, boolean lock);

  void insert(Reservation reservation);

  void fulfill(
      com.asagitech.management.scheduling.domain.Reservation reservation,
      UUID orderId,
      UUID reportId);

  void cancel(com.asagitech.management.scheduling.domain.Reservation reservation, String reason);

  void restore(com.asagitech.management.scheduling.domain.Reservation reservation);

  List<Reservation> list(
      UUID front, Instant from, Instant to, UUID responsible, int limit, int offset);
}
