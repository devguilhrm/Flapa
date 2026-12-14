package com.asagitech.management.checklists.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;

import com.asagitech.management.checklists.adapters.in.http.ChecklistResponses.*;
import com.asagitech.management.checklists.application.ChecklistQueries;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;

import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class ChecklistQueryController {
  @GetMapping("/checklists")
  @Operation(summary="Consultar catálogo corporativo publicado", description="Requer orders:read no perfil autenticado e usuário ativo. Filtros antecedem paginação; headers informam total e continuação.")
  public org.springframework.http.ResponseEntity<List<CatalogSummary>> catalog(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @RequestParam(required = false) UUID categoryId,
      @RequestParam(required = false) String q,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    var page = queries.catalog(identity.subject(), categoryId, q, limit, offset);
    return org.springframework.http.ResponseEntity.ok()
        .header("X-Total-Count", Long.toString(page.total()))
        .header("X-Limit", Integer.toString(page.limit()))
        .header("X-Offset", Integer.toString(page.offset()))
        .header("X-Has-Next", Boolean.toString((long) offset + page.items().size() < page.total()))
        .body(page.items().stream().map(row -> json.convertValue(row, CatalogSummary.class)).toList());
  }

  @GetMapping("/checklists/{versionId}")
  @Operation(summary="Consultar versão preservada do checklist", description="Requer orders:read no perfil autenticado e usuário ativo. Publicadas e arquivadas conservam grupos, perguntas e regras.")
  public CatalogVersion version(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID versionId) {
    return json.convertValue(queries.version(identity.subject(), versionId), CatalogVersion.class);
  }
  private final ChecklistQueries queries;

  private final tools.jackson.databind.ObjectMapper json;

  public ChecklistQueryController(
      ChecklistQueries queries, tools.jackson.databind.ObjectMapper json) {
    this.json = json;
    this.queries = queries;
  }

  @GetMapping("/equipment/{id}/checklists")
  @Operation(
      summary = "Listar checklists compatíveis",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<Summary> checklists(@io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id) {
    return queries.checklists(identity.subject(), id).stream()
        .map(row -> json.convertValue(row, Summary.class))
        .toList();
  }

  @GetMapping("/equipment/{id}/checklists/{version}")
  @Operation(
      summary = "Consultar perguntas do checklist",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public Details checklist(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id, @PathVariable UUID version) {
    return json.convertValue(queries.checklist(identity.subject(), id, version), Details.class);
  }
}
