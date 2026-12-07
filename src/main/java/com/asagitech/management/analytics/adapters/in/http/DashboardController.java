package com.asagitech.management.analytics.adapters.in.http;

import com.asagitech.management.analytics.api.DashboardQuery;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Instant;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Indicadores")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/indicators")
public class DashboardController {
  private final DashboardQuery query;

  public DashboardController(DashboardQuery query) {
    this.query = query;
  }

  @GetMapping
  @Operation(
      summary = "Calcular indicadores centrais da frente",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public Map<String, Object> calculate(
      @AuthenticationPrincipal Jwt identity,
      @RequestParam UUID workFrontId,
      @RequestParam Instant from,
      @RequestParam Instant to) {
    return query.calculate(identity.getSubject(), workFrontId, from, to);
  }
}
