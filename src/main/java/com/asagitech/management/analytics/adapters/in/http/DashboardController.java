package com.asagitech.management.analytics.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;

import com.asagitech.management.analytics.adapters.in.http.DashboardResponses.*;
import com.asagitech.management.analytics.api.DashboardQuery;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Instant;
import java.util.*;
import org.springframework.context.annotation.Profile;

import org.springframework.web.bind.annotation.*;

@Tag(name = "Indicadores")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/indicators")
public class DashboardController {
  private final DashboardQuery query;

  private final tools.jackson.databind.ObjectMapper json;

  public DashboardController(DashboardQuery query, tools.jackson.databind.ObjectMapper json) {
    this.json = json;
    this.query = query;
  }

  @GetMapping
  @Operation(
      summary = "Calcular indicadores centrais da frente",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public Dashboard calculate(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @RequestParam UUID workFrontId,
      @RequestParam Instant from,
      @RequestParam Instant to) {
    return json.convertValue(
        query.calculate(identity.subject(), workFrontId, from, to), Dashboard.class);
  }
}
