package com.asagitech.management.fleet.adapters.in.http;

import com.asagitech.management.fleet.adapters.in.http.FleetResponses.*;
import com.asagitech.management.fleet.application.FleetQueries;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
  public List<EquipmentSummary> equipment(
      @AuthenticationPrincipal Jwt identity,
      @RequestParam UUID workFrontId,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return queries.equipment(identity.getSubject(), workFrontId, limit, offset).stream()
        .map(row -> json.convertValue(row, EquipmentSummary.class))
        .toList();
  }
}
