package com.asagitech.management.scheduling.application;

import java.time.Instant;
import java.util.*;

public interface ScheduleRepository {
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
      long version) {}

  UUID lockEquipmentFront(UUID equipmentId);

  Optional<Reservation> find(UUID id, boolean lock);

  void insert(Reservation reservation);

  void fulfill(UUID id, UUID orderId);

  void cancel(UUID id, String reason);

  List<Reservation> list(UUID front, Instant from, Instant to, int limit, int offset);
}
