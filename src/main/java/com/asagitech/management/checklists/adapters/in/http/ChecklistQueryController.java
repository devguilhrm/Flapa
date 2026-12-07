package com.asagitech.management.checklists.adapters.in.http;

import com.asagitech.management.checklists.application.ChecklistQueries;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class ChecklistQueryController {
  private final ChecklistQueries queries;

  public ChecklistQueryController(ChecklistQueries queries) {
    this.queries = queries;
  }

  @GetMapping("/equipment/{id}/checklists")
  @Operation(
      summary = "Listar checklists compatíveis",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<Map<String, Object>> checklists(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    return queries.checklists(identity.getSubject(), id);
  }

  @GetMapping("/equipment/{id}/checklists/{version}")
  @Operation(
      summary = "Consultar perguntas do checklist",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public Map<String, Object> checklist(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID id, @PathVariable UUID version) {
    return queries.checklist(identity.getSubject(), id, version);
  }
}
