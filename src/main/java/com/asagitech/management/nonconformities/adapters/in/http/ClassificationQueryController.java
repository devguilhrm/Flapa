package com.asagitech.management.nonconformities.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;

import com.asagitech.management.nonconformities.adapters.in.http.TreatmentResponses.*;
import com.asagitech.management.nonconformities.application.ClassificationQueries;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;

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
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable String kind) {
    return queries.classifications(identity.subject(), kind).stream()
        .map(row -> json.convertValue(row, Classification.class))
        .toList();
  }
}
