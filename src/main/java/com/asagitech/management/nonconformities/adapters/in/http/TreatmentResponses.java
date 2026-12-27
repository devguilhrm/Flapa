package com.asagitech.management.nonconformities.adapters.in.http;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.*;

public final class TreatmentResponses {

  private TreatmentResponses() {}

  public enum State {
    OPEN,
    ASSIGNED,
    IN_PROGRESS,
    AWAITING_REVIEW,
    COMPLETED,
    CANCELLED,
  }

  public enum Severity {
    LOW,
    MEDIUM,
    HIGH,
    CRITICAL,
  }

  @Schema(name = "NonconformitiesDetails")
  public record Details(
      UUID id,
      UUID resposta_origem_id,
      UUID componente_id,
      UUID tipo_defeito_id,
      String descricao,
      Severity criticidade,
      State situacao,
      @Schema(
              types = {"string", "null"},
              format = "uuid")
          UUID responsavel_id,
      @Schema(
              types = {"string", "null"},
              format = "date-time")
          Instant prazo_conclusao_em,
      Instant aberta_em,
      @Schema(
              types = {"string", "null"},
              format = "date-time")
          Instant concluida_em,
      long versao,
      UUID frente_trabalho_id,
      @Schema(
              types = {"string", "null"},
              format = "uuid")
          UUID cycleId,
      UUID orderId,
      UUID equipmentId,
      UUID sourceRevisionId,
      UUID currentRevisionId,
      String currentRevisionStatus,
      String fleetNumber,
      String equipmentName,
      String itemDescription,
      String componentName,
      String defectTypeName,
      String responsibleName,
      String actionDescription,
      UUID executorId,
      List<HistoryEvent> history,
      List<Cycle> cycles,
      List<Reinspection> reinspections) {}

  public record Reinspection(
      UUID id,
      UUID revisionId,
      UUID orderId,
      String inspectorName,
      Instant completedAt,
      String result,
      Instant linkedAt) {}

  public record ReinspectionCandidate(
      UUID revisionId, UUID orderId, String inspectorName, Instant completedAt) {}

  public record Cycle(
      UUID id,
      int number,
      Instant startedAt,
      Instant submittedAt,
      Instant closedAt,
      String absenceReason,
      List<Action> actions,
      List<CorrectionEvidence> evidence,
      Decision decision) {}

  public record Action(
      UUID id,
      UUID executorId,
      String executorName,
      String description,
      Instant startedAt,
      Instant completedAt) {}

  public record CorrectionEvidence(
      UUID id, String name, String contentType, String sha256, Instant uploadedAt) {}

  public record Decision(
      UUID id,
      UUID verifierId,
      String verifierName,
      String result,
      String observation,
      Instant reviewedAt) {}

  public record HistoryEvent(
      UUID id,
      UUID actorId,
      String actorName,
      String action,
      String observation,
      Instant occurredAt) {}

  @Schema(name = "NonconformitiesClassification")
  public record Classification(UUID id, String name) {}
}
