package com.asagitech.management.access.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;

import com.asagitech.management.access.adapters.in.http.AccessResponses.*;
import com.asagitech.management.access.application.AccessDirectory;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;

import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class AccessQueryController {
  private final AccessDirectory queries;

  private final tools.jackson.databind.ObjectMapper json;

  public AccessQueryController(AccessDirectory queries, tools.jackson.databind.ObjectMapper json) {
    this.json = json;
    this.queries = queries;
  }

  @GetMapping("/work-fronts")
  @Operation(
      summary = "Listar frentes autorizadas",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<WorkFront> fronts(@io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity) {
    return queries.workFronts(identity.subject()).stream()
        .map(row -> json.convertValue(row, WorkFront.class))
        .toList();
  }

  @GetMapping("/users")
  @Operation(
      summary = "Listar responsáveis ativos da frente",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<User> users(@io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @RequestParam UUID workFrontId) {
    return queries.users(identity.subject(), workFrontId).stream()
        .map(row -> json.convertValue(row, User.class))
        .toList();
  }
}
