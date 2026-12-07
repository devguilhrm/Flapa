package com.asagitech.management.catalog.application;

import com.asagitech.management.catalog.domain.Equipment;
import java.time.Instant;
import java.util.*;

/** Escrita do agregado sob lock e leitura do histórico de lotação. */
public interface EquipmentRepository {
  record Allocation(UUID id, UUID workFrontId, Instant startedAt, Instant endedAt) {}

  Optional<Equipment> find(UUID id, boolean lock);

  boolean matches(UUID id, long version, String action, String reason);

  void insert(Equipment equipment, UUID actor, Instant now);

  void save(
      Equipment before, Equipment after, UUID actor, String action, String reason, Instant now);

  List<Allocation> allocations(UUID equipmentId);

  List<Map<String, Object>> history(UUID equipmentId);

  List<Map<String, Object>> references(String kind, int limit, int offset);
}
