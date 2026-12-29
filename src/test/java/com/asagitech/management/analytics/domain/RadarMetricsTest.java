package com.asagitech.management.analytics.domain;

import static org.junit.jupiter.api.Assertions.*;

import com.asagitech.management.analytics.domain.RadarMetrics.*;
import java.util.*;
import org.junit.jupiter.api.Test;

class RadarMetricsTest {
  @Test
  void preservesFrontendRatiosAndWeightsTotalsByFailures() {
    var entries = List.of(entry(100, 20, 2), entry(80, 10, 1));
    var t = RadarMetrics.totals(entries);
    assertEquals(60, t.mtbf());
    assertEquals(10, t.mttr());
    assertEquals(180.0 / 210 * 100, t.disponibilidade());
    assertEquals(Math.exp(-1), RadarMetrics.reliability(60, t.mtbf()));
    assertEquals(1, RadarMetrics.reliability(0, t.mtbf()));
  }

  @Test
  void emptyOrZeroFailuresDoNotInventMeans() {
    var empty = RadarMetrics.totals(List.of());
    assertNull(empty.mtbf());
    assertNull(empty.mttr());
    assertNull(empty.disponibilidade());
    var noFailure = RadarMetrics.totals(List.of(entry(100, 0, 0)));
    assertNull(noFailure.mtbf());
    assertEquals(100, noFailure.disponibilidade());
    assertNull(RadarMetrics.reliability(24, null));
    assertNull(RadarMetrics.reliability(24, 0.0));
  }

  @Test
  void paretoSortsAndAccumulatesWithoutAssumingEightyTwenty() {
    var groups = RadarMetrics.pareto(Map.of("B", 2L, "A", 2L, "C", 1L));
    assertEquals(
        List.of(new Group("A", 2, 40), new Group("B", 2, 80), new Group("C", 1, 100)), groups);
    assertEquals(List.of(), RadarMetrics.pareto(Map.of()));
  }

  @Test
  void rejectsNonFiniteHoursAndMismatchedCausePopulation() {
    assertThrows(IllegalArgumentException.class, () -> entry(Double.NaN, 0, 0));
    assertThrows(
        IllegalArgumentException.class,
        () ->
            new Sample(
                UUID.randomUUID(),
                UUID.randomUUID(),
                "2026-01",
                10,
                1,
                2,
                "Boletim",
                List.of(new Cause("Causa", 1))));
  }

  private Entry entry(double operation, double repair, long failures) {
    return new Entry(
        new Sample(
            UUID.randomUUID(),
            UUID.randomUUID(),
            "2026-01",
            operation,
            repair,
            failures,
            "Boletim",
            failures == 0 ? List.of() : List.of(new Cause("Causa", failures))),
        UUID.randomUUID(),
        "FL-1");
  }
}
