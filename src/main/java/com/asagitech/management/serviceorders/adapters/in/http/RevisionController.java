package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;

import com.asagitech.management.serviceorders.adapters.in.http.OrderResponses.*;
import com.asagitech.management.serviceorders.application.*;
import com.asagitech.management.serviceorders.application.RevisionDetails.Response;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.context.annotation.Profile;

import org.springframework.web.bind.annotation.*;

@Tag(name = "Revisões")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/service-orders")
public class RevisionController {
  public record CreateRevision(@NotNull UUID id, @NotNull UUID checklistVersionId) {}

  public record SaveAnswers(
      @Positive long expectedVersion,
      @NotNull @Size(min = 1, max = 500) List<@NotNull Response> responses) {}

  private final RevisionService revisions;

  private final tools.jackson.databind.ObjectMapper json;

  public RevisionController(RevisionService revisions, tools.jackson.databind.ObjectMapper json) {
    this.json = json;
    this.revisions = revisions;
  }

  @PostMapping("/{orderId}/revisions")
  @Operation(
      summary = "Iniciar primeira revisão",
      description = "Requer escopo orders:write e autorização contextual quando aplicável.")
  public RevisionDetails create(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID orderId,
      @Valid @RequestBody CreateRevision request) {
    return revisions.create(
        identity.subject(), orderId, request.id(), request.checklistVersionId());
  }

  public record Rectify(@NotNull UUID id, @NotBlank @Size(max = 4000) String reason) {}

  @PostMapping("/revisions/{sourceId}/rectifications")
  @Operation(
      summary = "Retificar última revisão selada",
      description = "Requer escopo orders:write e autorização contextual quando aplicável.")
  public RevisionDetails rectify(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID sourceId,
      @Valid @RequestBody Rectify request) {
    return revisions.rectify(identity.subject(), sourceId, request.id(), request.reason());
  }

  @GetMapping("/revisions/{id}")
  @Operation(
      summary = "Consultar revisão e respostas",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public RevisionDetails get(@io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id) {
    return revisions.get(identity.subject(), id);
  }

  @PostMapping("/revisions/{id}/answers")
  @Operation(
      summary = "Salvar lote de respostas com versão",
      description = "Requer escopo orders:write e autorização contextual quando aplicável.")
  public RevisionDetails save(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @Valid @RequestBody SaveAnswers request) {
    return revisions.save(
        identity.subject(), id, request.expectedVersion(), request.responses());
  }

  @GetMapping("/revisions/{id}/content")
  @Operation(
      summary = "Consultar perguntas, evidências e classificações",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public Content content(@io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id) {
    return json.convertValue(revisions.content(identity.subject(), id), Content.class);
  }

  @GetMapping("/revisions/{id}/pending")
  @Operation(
      summary = "Consultar pendências impeditivas da selagem",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public Map<UUID, List<String>> pending(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id) {
    return revisions.pending(identity.subject(), id);
  }
}
