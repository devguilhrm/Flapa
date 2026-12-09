package com.asagitech.management.nonconformities.adapters.in.http;

import com.asagitech.management.nonconformities.adapters.in.http.TreatmentResponses.*;
import com.asagitech.management.nonconformities.application.ClassificationQueries;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class ClassificationQueryController {
  private final ClassificationQueries queries;

  private final tools.jackson.databind.ObjectMapper json;

  public ClassificationQueryController(
      ClassificationQueries queries, tools.jackson.databind.ObjectMapper json) {
    this.json = json;
    this.queries = queries;
  }

  @GetMapping("/{kind:components|defect-types}")
  @Operation(
      summary = "Listar classificações disponíveis",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<Classification> classifications(
      @AuthenticationPrincipal Jwt identity, @PathVariable String kind) {
    return queries.classifications(identity.getSubject(), kind).stream()
        .map(row -> json.convertValue(row, Classification.class))
        .toList();
  }
}
