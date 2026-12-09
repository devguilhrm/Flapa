package com.asagitech.management.analytics.domain;

import java.text.Collator;
import java.time.YearMonth;
import java.util.*;

/** Formula frontend-v1: totais declarados por equipamento/mes, nao inferidos de NC. */
public final class RadarMetrics {
  private RadarMetrics() {}

  public record Cause(String name, long quantity) {
    public Cause {
      if (name == null || name.isBlank() || name.length() > 160 || quantity <= 0)
        throw new IllegalArgumentException("Causa invalida.");
      name = name.strip();
    }
  }

  public record Sample(
      UUID id,
      UUID equipmentId,
      String period,
      double operatingHours,
      double repairHours,
      long resolvedFailures,
      String sourceReference,
      List<Cause> causes) {
    public Sample {
      if (id == null
          || equipmentId == null
          || period == null
          || sourceReference == null
          || sourceReference.isBlank()
          || sourceReference.length() > 2000
          || causes == null
          || !Double.isFinite(operatingHours)
          || !Double.isFinite(repairHours)
          || operatingHours < 0
          || repairHours < 0
          || resolvedFailures < 0) throw new IllegalArgumentException("Amostra invalida.");
      try {
        YearMonth.parse(period);
      } catch (java.time.DateTimeException error) {
        throw new IllegalArgumentException("Periodo invalido.");
      }
      causes = causes.stream().sorted(Comparator.comparing(Cause::name)).toList();
      sourceReference = sourceReference.strip();
      long sum = 0;
      var names = new HashSet<String>();
      for (var c : causes) {
        sum = Math.addExact(sum, c.quantity());
        if (!names.add(c.name())) throw new IllegalArgumentException("Causa repetida.");
      }
      if (sum != resolvedFailures)
        throw new IllegalArgumentException("Causas devem totalizar as falhas resolvidas.");
    }
  }

  public record Entry(Sample sample, UUID workFrontId, String equipment) {}

  public record Totals(
      double horasOperacao,
      double horasReparo,
      long falhasResolvidas,
      Double mtbf,
      Double mttr,
      Double disponibilidade) {}

  public record Series(
      String periodo,
      double horasOperacao,
      double horasReparo,
      long falhasResolvidas,
      Double mtbf,
      Double mttr,
      Double disponibilidade) {}

  public record Group(String nome, long quantidade, long acumulado) {}

  public record EquipmentGroup(UUID equipmentId, String nome, long quantidade, long acumulado) {}

  public record Result(
      String formulaVersion,
      String basis,
      String status,
      java.time.Instant calculatedAt,
      UUID workFrontId,
      String fromInclusive,
      String toExclusive,
      double horizonHours,
      int sampleSize,
      List<UUID> sourceIds,
      List<String> equipamentos,
      Totals total,
      List<Series> serie,
      List<Group> paretoCauses,
      List<EquipmentGroup> paretoEquipment,
      Double reliability) {}

  public static Totals totals(List<Entry> entries) {
    double operation = 0, repair = 0;
    long failures = 0;
    for (var entry : entries) {
      var s = entry.sample();
      operation += s.operatingHours();
      repair += s.repairHours();
      failures = Math.addExact(failures, s.resolvedFailures());
    }
    if (!Double.isFinite(operation + repair))
      throw new IllegalArgumentException("Totais fora do limite.");
    return new Totals(
        operation,
        repair,
        failures,
        failures == 0 ? null : operation / failures,
        failures == 0 ? null : repair / failures,
        operation + repair == 0 ? null : operation / (operation + repair) * 100);
  }

  public static Double reliability(double hours, Double mtbf) {
    if (!Double.isFinite(hours) || hours < 0 || mtbf == null || !Double.isFinite(mtbf) || mtbf <= 0)
      return null;
    return Math.exp(-hours / mtbf);
  }

  public static List<EquipmentGroup> paretoEquipment(
      Map<String, Long> counts, Map<String, String> names) {
    var collator = Collator.getInstance(Locale.forLanguageTag("pt-BR"));
    var ids = new ArrayList<>(counts.keySet());
    ids.sort(
        (a, b) -> {
          int c = Long.compare(counts.get(b), counts.get(a));
          if (c != 0) return c;
          c = collator.compare(names.get(a), names.get(b));
          return c != 0 ? c : a.compareTo(b);
        });
    long total = 0;
    for (long count : counts.values()) total = Math.addExact(total, count);
    long cumulative = 0;
    var result = new ArrayList<EquipmentGroup>();
    for (String id : ids) {
      long count = counts.get(id);
      if (count <= 0) continue;
      cumulative = Math.addExact(cumulative, count);
      result.add(
          new EquipmentGroup(
              UUID.fromString(id),
              names.get(id),
              count,
              Math.round((double) cumulative / total * 100)));
    }
    return List.copyOf(result);
  }

  public static List<Group> pareto(Map<String, Long> counts) {
    var rows = new ArrayList<>(counts.entrySet());
    var collator = Collator.getInstance(Locale.forLanguageTag("pt-BR"));
    rows.sort(
        (a, b) -> {
          int c = Long.compare(b.getValue(), a.getValue());
          if (c != 0) return c;
          c = collator.compare(a.getKey(), b.getKey());
          return c != 0 ? c : a.getKey().compareTo(b.getKey());
        });
    long total = 0;
    for (var e : rows) total = Math.addExact(total, e.getValue());
    long cumulative = 0;
    var groups = new ArrayList<Group>();
    for (var e : rows) {
      if (e.getValue() <= 0) continue;
      cumulative = Math.addExact(cumulative, e.getValue());
      groups.add(
          new Group(e.getKey(), e.getValue(), Math.round((double) cumulative / total * 100)));
    }
    return List.copyOf(groups);
  }
}
