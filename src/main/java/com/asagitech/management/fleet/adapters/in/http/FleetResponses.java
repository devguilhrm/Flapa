package com.asagitech.management.fleet.adapters.in.http;

import com.asagitech.management.fleet.domain.Equipment.Availability;
import com.asagitech.management.fleet.domain.Equipment.Operation;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.*;

public final class FleetResponses {
  private FleetResponses() {}

  @Schema(name = "FleetReference")
  public record Reference(
      UUID id,
      String name,
      @Schema(
              types = {"string", "null"},
              format = "uuid")
          UUID manufacturerId,
      @Schema(
              types = {"string", "null"},
              format = "uuid")
          UUID categoryId) {}

  @Schema(name = "FleetEquipmentSummary")
  public record EquipmentSummary(
      UUID id,
      String fleetNumber,
      UUID modelId,
      String modelName,
      @Schema(
              types = {"string", "null"},
              format = "uuid")
          UUID categoryId,
      String categoryName, UUID manufacturerId, String manufacturerName,
      UUID workFrontId, String workFrontName, boolean active, long version,
      String assetNumber, String licensePlate, String serialNumber, String qrToken, Integer manufactureYear,
      String internalCode, Availability availability, Operation operation) {}

  @Schema(name = "FleetHistoryEvent")
  public record HistoryEvent(
      UUID actorId,
      String action,
      @Schema(types = {"string", "null"}) String reason,
      long version,
      Instant occurredAt, Availability availability, Operation operation) {}
}
