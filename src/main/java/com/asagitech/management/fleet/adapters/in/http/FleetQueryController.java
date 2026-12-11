package com.asagitech.management.fleet.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;

import com.asagitech.management.fleet.adapters.in.http.FleetResponses.*;
import com.asagitech.management.fleet.application.FleetQueries;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;

import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class FleetQueryController {
  private final FleetQueries queries;

  private final tools.jackson.databind.ObjectMapper json;

  public FleetQueryController(FleetQueries queries, tools.jackson.databind.ObjectMapper json) {
    this.json = json;
    this.queries = queries;
  }

  @GetMapping("/equipment")
  @Operation(
      summary = "Listar equipamentos da frente",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public org.springframework.http.ResponseEntity<List<EquipmentSummary>> equipment(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @RequestParam UUID workFrontId,
      @RequestParam(defaultValue = "false") boolean includeInactive,
      @RequestParam(required = false) String q,
      @RequestParam(required = false) UUID modelId,
      @RequestParam(required = false) UUID manufacturerId,
      @RequestParam(required = false) UUID categoryId,
      @RequestParam(required = false) Boolean active,
      @RequestParam(required = false) String fleetNumber,
      @RequestParam(required = false) String licensePlate,
      @RequestParam(required = false) String plateEnding,
      @RequestParam(required = false) String assetNumber,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    var page = queries.equipment(identity.subject(), new FleetQueries.Filter(workFrontId,
        includeInactive, q, modelId, manufacturerId, categoryId, active, fleetNumber,
        licensePlate, plateEnding, assetNumber, limit, offset));
    var items = page.items().stream()
        .map(row -> json.convertValue(row, EquipmentSummary.class))
        .toList();
    return org.springframework.http.ResponseEntity.ok()
        .header("X-Total-Count", Long.toString(page.total()))
        .header("X-Limit", Integer.toString(page.limit()))
        .header("X-Offset", Integer.toString(page.offset()))
        .header("X-Has-Next", Boolean.toString(page.hasNext())).body(items);
  }
}
