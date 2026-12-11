package com.asagitech.management.nonconformities.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;

import com.asagitech.management.nonconformities.adapters.in.http.TreatmentResponses.*;
import com.asagitech.management.nonconformities.api.TreatmentCommands;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;
import org.springframework.context.annotation.Profile;

import org.springframework.web.bind.annotation.*;

@Tag(name = "Não conformidades")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/nonconformities")
public class TreatmentController {
  public record Assign(
      @Positive long expectedVersion, @NotNull UUID responsibleId, @NotNull Instant deadline) {}

  public record Submit(
      @Positive long expectedVersion,
      @NotBlank @Size(max = 4000) String description,
      @NotNull Instant startedAt) {}

  public record Review(
      @Positive long expectedVersion,
      @NotNull UUID cycleId,
      boolean approved,
      @NotBlank @Size(max = 4000) String observation) {}

  private final TreatmentCommands commands;

  private final tools.jackson.databind.ObjectMapper json;

  public TreatmentController(TreatmentCommands commands, tools.jackson.databind.ObjectMapper json) {
    this.json = json;
    this.commands = commands;
  }

  @GetMapping
  @Operation(
      summary = "Listar não conformidades por frente",
      description =
          "Requer orders:read e acesso à frente histórica. Filtros são aplicados antes da"
              + " paginação.")
  public List<Details> list(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @RequestParam UUID workFrontId,
      @RequestParam(required = false) UUID responsibleId,
      @RequestParam(required = false) String status,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return commands
        .list(identity.subject(), workFrontId, responsibleId, status, limit, offset)
        .stream()
        .map(row -> json.convertValue(row, Details.class))
        .toList();
  }

  @GetMapping("/{id}")
  @Operation(
      summary = "Consultar não conformidade",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public Details get(@io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id) {
    return json.convertValue(commands.get(identity.subject(), id), Details.class);
  }

  @PostMapping("/{id}/assign")
  @Operation(
      summary = "Atribuir responsável e prazo",
      description =
          "Requer escopo maintenance:supervise e autorização contextual quando aplicável.")
  public Details assign(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @Valid @RequestBody Assign request) {
    return json.convertValue(
        commands.assign(
            identity.subject(),
            id,
            request.expectedVersion(),
            request.responsibleId(),
            request.deadline()),
        Details.class);
  }

  @PostMapping("/{id}/submit")
  @Operation(
      summary = "Submeter intervenção para verificação",
      description = "Requer escopo maintenance:write e autorização contextual quando aplicável.")
  public Details submit(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @Valid @RequestBody Submit request) {
    return json.convertValue(
        commands.submit(
            identity.subject(),
            id,
            request.expectedVersion(),
            request.description(),
            request.startedAt()),
        Details.class);
  }

  @PostMapping("/{id}/review")
  @Operation(
      summary = "Aprovar ou reprovar ciclo com outro verificador",
      description =
          "Requer escopo maintenance:supervise e autorização contextual quando aplicável.")
  public Details review(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @Valid @RequestBody Review request) {
    return json.convertValue(
        commands.review(
            identity.subject(),
            id,
            request.expectedVersion(),
            request.cycleId(),
            request.approved(),
            request.observation()),
        Details.class);
  }
}
