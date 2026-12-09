package com.asagitech.management.analytics.adapters.in.http;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.*;

public final class DashboardResponses {
  private DashboardResponses() {}

  @Schema(name = "AnalyticsDashboard")
  public record Dashboard(
      String formulaVersion,
      Instant calculatedAt,
      UUID workFrontId,
      Instant fromInclusive,
      Instant toExclusive,
      String durationUnit,
      long completedOrders,
      long ordersWithNonconformities,
      long conformingAnswers,
      long nonconformingAnswers,
      long notApplicableAnswers,
      @Schema(types = {"number", "null"}) Double ordersWithNonconformitiesRatio,
      @Schema(types = {"number", "null"}) Double conformityRatio,
      long pendingNonconformities,
      long criticalNonconformities,
      long overdueNonconformities,
      long withoutDeadline,
      @Schema(types = {"number", "null"}) Double meanTimeToCompletionHours,
      long cohortSize,
      long cohortCompleted,
      long cohortTreated,
      @Schema(types = {"number", "null"}) Double cohortCorrectionRatio,
      @Schema(types = {"number", "null"}) Double cohortTreatmentRatio,
      List<EquipmentRank> equipmentRanking,
      Schedule schedule,
      List<Recurrence> recurrence,
      int recurrenceThreshold,
      List<Productivity> productivity,
      Activity activity,
      Reliability reliability) {}

  @Schema(name = "AnalyticsEquipmentRank")
  public record EquipmentRank(UUID equipmentId, String fleetNumber, long count) {}

  @Schema(name = "AnalyticsSchedule")
  public record Schedule(long total, long fulfilled, long overdue) {}

  @Schema(name = "AnalyticsRecurrence")
  public record Recurrence(UUID equipmentId, UUID componentId, UUID defectTypeId, long count) {}

  @Schema(name = "AnalyticsProductivity")
  public record Productivity(UUID actorId, String name, long count) {}

  @Schema(name = "AnalyticsActivity")
  public record Activity(long ordersInExecution, long awaitingReview) {}

  @Schema(name = "AnalyticsReliability")
  public record Reliability(
      String status,
      @Schema(types = {"number", "null"}) Double mtbfHours,
      @Schema(types = {"number", "null"}) Double mttrHours,
      @Schema(types = {"string", "null"}) String reason) {}
}
