package com.asagitech.management.catalog.adapters.in.http;

import com.asagitech.management.catalog.api.CatalogQueries;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Consultas de catálogo")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class CatalogQueryController {
  private final CatalogQueries queries;

  public CatalogQueryController(CatalogQueries queries) {
    this.queries = queries;
  }

  @GetMapping("/work-fronts")
  @Operation(
      summary = "Listar frentes autorizadas",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<Map<String, Object>> fronts(@AuthenticationPrincipal Jwt identity) {
    return queries.workFronts(identity.getSubject());
  }

  @GetMapping("/equipment")
  @Operation(
      summary = "Listar equipamentos da frente",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<Map<String, Object>> equipment(
      @AuthenticationPrincipal Jwt identity,
      @RequestParam UUID workFrontId,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return queries.equipment(identity.getSubject(), workFrontId, limit, offset);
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

  @GetMapping("/{kind:components|defect-types}")
  @Operation(
      summary = "Listar classificações disponíveis",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<Map<String, Object>> classifications(
      @AuthenticationPrincipal Jwt identity, @PathVariable String kind) {
    return queries.classifications(identity.getSubject(), kind);
  }

  @GetMapping("/users")
  @Operation(
      summary = "Listar responsáveis ativos da frente",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<Map<String, Object>> users(
      @AuthenticationPrincipal Jwt identity, @RequestParam UUID workFrontId) {
    return queries.users(identity.getSubject(), workFrontId);
  }
}
