package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.fleet.api.MeterConfiguration;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.*;

public final class OrderResponses {
  private OrderResponses() {}

  @Schema(name = "ServiceordersHistory")
  public record History(
      List<Revision> revisions, List<Event> events, List<Nonconformity> nonconformities) {}

  @Schema(name = "ServiceordersRevision")
  public record Revision(
      UUID id,
      int number,
      String status,
      long version,
      @Schema(types = {"string", "null"}) String hash,
      @Schema(
              types = {"string", "null"},
              format = "uuid")
          UUID sourceRevisionId,
      @Schema(types = {"string", "null"}) String reason,
      Instant createdAt,
      @Schema(
              types = {"string", "null"},
              format = "date-time")
          Instant sealedAt) {}

  @Schema(name = "ServiceordersEvent")
  public record Event(String type, UUID actorId, Instant occurredAt) {}

  @Schema(name = "ServiceordersNonconformity")
  public record Nonconformity(
      UUID id,
      UUID resposta_origem_id,
      UUID componente_id,
      UUID tipo_defeito_id,
      String descricao,
      String criticidade,
      String situacao,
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
      long versao) {}

  @Schema(name = "ServiceordersContent")
  public record Content(
      Checklist checklist,
      MeterConfiguration meterConfiguration,
      @Schema(types = {"object", "null"}) Preparation preparation,
      List<Item> items,
      List<Evidence> evidence,
      List<RemovedEvidence> removedEvidence,
      List<Finding> findings) {}

  public record Preparation(
      UUID id,
      UUID revisionId,
      UUID actorId,
      long baseVersion,
      PreparationDetails details,
      Instant receivedAt,
      String correctionReason) {}

  public record PreparationDetails(
      String location,
      String operator,
      String notes,
      String hourMeter,
      String odometer,
      Instant observedAt) {}

  public record RemovedEvidence(
      UUID id, UUID actorId, long baseVersion, String reason, java.time.Instant removedAt) {}

  public record Checklist(UUID id, int number, String name) {}

  @Schema(name = "ServiceordersItem")
  public record Item(
      UUID id,
      UUID grupo_id,
      String codigo,
      String descricao,
      int ordem,
      boolean obrigatorio,
      boolean permite_nao_aplicavel,
      boolean exige_observacao_nao_conformidade,
      boolean exige_evidencia_nao_conformidade,
      String instrucao,
      String group_title) {}

  @Schema(name = "ServiceordersEvidence")
  public record Evidence(
      UUID id,
      UUID itemId,
      String name,
      String contentType,
      @Schema(types = {"string", "null"}) String hash) {}

  @Schema(name = "ServiceordersFinding")
  public record Finding(
      UUID id,
      UUID itemId,
      UUID componentId,
      UUID defectTypeId,
      String severity,
      String description) {}
}
