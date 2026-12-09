package com.asagitech.management.analytics.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.analytics.domain.RadarMetrics;
import com.asagitech.management.analytics.domain.RadarMetrics.*;
import com.asagitech.management.fleet.api.EquipmentAccess;
import com.asagitech.management.platform.api.*;
import java.time.*;
import java.util.*;

public class RadarService {
  private final RadarStore store;
  private final AccessPolicy access;
  private final EquipmentAccess fleet;
  private final TransactionRunner tx;
  private final Clock clock;

  public RadarService(
      RadarStore store,
      AccessPolicy access,
      EquipmentAccess fleet,
      TransactionRunner tx,
      Clock clock) {
    this.store = store;
    this.access = access;
    this.fleet = fleet;
    this.tx = tx;
    this.clock = clock;
  }

  public Entry record(String subject, Sample sample) {
    return tx.execute(
        () -> {
          UUID actor = access.actor(subject);
          fleet.lock(sample.equipmentId());
          var existing = store.find(sample.id());
          if (existing.isPresent()) {
            access.requireWorkFront(actor, existing.get().workFrontId());
            if (!existing.get().sample().equals(sample))
              throw new BusinessException(
                  BusinessException.Kind.CONFLICT,
                  "IDEMPOTENCY_CONFLICT",
                  "Amostra diferente para o mesmo ID.");
            return existing.get();
          }
          var equipment = fleet.lockActive(sample.equipmentId());
          access.requireWorkFront(actor, equipment.workFrontId());
          return store.insert(sample, equipment.workFrontId(), actor);
        });
  }

  public Entry get(String subject, UUID id) {
    UUID actor = access.actor(subject);
    var row =
        store
            .find(id)
            .orElseThrow(
                () ->
                    new BusinessException(
                        BusinessException.Kind.NOT_FOUND,
                        "SAMPLE_NOT_FOUND",
                        "Amostra nao encontrada."));
    access.requireWorkFront(actor, row.workFrontId());
    return row;
  }

  public Result calculate(
      String subject, UUID front, UUID equipment, String from, String to, double horizon) {
    access.requireWorkFront(access.actor(subject), front);
    java.time.YearMonth start, end;
    try {
      start = YearMonth.parse(from);
      end = YearMonth.parse(to);
    } catch (java.time.DateTimeException error) {
      throw new IllegalArgumentException("Periodo invalido.");
    }
    if (!start.isBefore(end)
        || java.time.temporal.ChronoUnit.MONTHS.between(start, end) > 120
        || !Double.isFinite(horizon)
        || horizon < 0) throw new IllegalArgumentException("Janela ou horizonte invalido.");
    var entries = store.list(front, equipment, from, to);
    var total = RadarMetrics.totals(entries);
    var months = new TreeMap<String, List<Entry>>();
    var causes = new HashMap<String, Long>();
    var machines = new HashMap<String, Long>();
    var machineNames = new HashMap<String, String>();
    for (var entry : entries) {
      var s = entry.sample();
      months.computeIfAbsent(s.period(), k -> new ArrayList<>()).add(entry);
      machines.merge(s.equipmentId().toString(), s.resolvedFailures(), Math::addExact);
      machineNames.put(s.equipmentId().toString(), entry.equipment());
      for (var c : s.causes()) causes.merge(c.name(), c.quantity(), Math::addExact);
    }
    var series = new ArrayList<Series>();
    for (var month = start; month.isBefore(end); month = month.plusMonths(1)) {
      var t = RadarMetrics.totals(months.getOrDefault(month.toString(), List.of()));
      series.add(
          new Series(
              month.toString(),
              t.horasOperacao(),
              t.horasReparo(),
              t.falhasResolvidas(),
              t.mtbf(),
              t.mttr(),
              t.disponibilidade()));
    }
    return new Result(
        "radar-frontend-v1",
        "DECLARED_MONTHLY_TOTALS",
        entries.isEmpty() ? "UNAVAILABLE" : "AVAILABLE",
        clock.instant(),
        front,
        from,
        to,
        horizon,
        entries.size(),
        entries.stream().map(e -> e.sample().id()).toList(),
        entries.stream().map(Entry::equipment).distinct().sorted().toList(),
        total,
        series,
        RadarMetrics.pareto(causes),
        RadarMetrics.paretoEquipment(machines, machineNames),
        RadarMetrics.reliability(horizon, total.mtbf()));
  }
}
