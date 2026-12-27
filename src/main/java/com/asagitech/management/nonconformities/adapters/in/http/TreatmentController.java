package com.asagitech.management.nonconformities.adapters.in.http;

import com.asagitech.management.nonconformities.adapters.in.http.TreatmentResponses.*;
import com.asagitech.management.nonconformities.api.TreatmentCommands;
import com.asagitech.management.nonconformities.api.TreatmentFilter;
import com.asagitech.management.platform.api.HttpActor;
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
      @NotNull Instant startedAt,
      @Size(max = 4000) String absenceReason) {}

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
  public org.springframework.http.ResponseEntity<List<Details>> list(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @RequestParam UUID workFrontId,
      @RequestParam(required = false) UUID responsibleId,
      @RequestParam(required = false) String status,
      @RequestParam(required = false) String q,
      @RequestParam(required = false) UUID equipmentId,
      @RequestParam(required = false) String severity,
      @RequestParam(required = false) Instant from,
      @RequestParam(required = false) Instant to,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    var filter = new TreatmentFilter(responsibleId, status, q, equipmentId, severity, from, to);
    var items =
        commands.list(identity.subject(), workFrontId, filter, limit, offset).stream()
            .map(row -> json.convertValue(row, Details.class))
            .toList();
    long total = commands.count(identity.subject(), workFrontId, filter);
    return org.springframework.http.ResponseEntity.ok()
        .header("X-Total-Count", Long.toString(total))
        .header("X-Limit", Integer.toString(limit))
        .header("X-Offset", Integer.toString(offset))
        .header("X-Has-Next", Boolean.toString((long) offset + items.size() < total))
        .body(items);
  }

  @GetMapping("/{id}")
  @Operation(
      summary = "Consultar não conformidade",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public Details get(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id) {
    return json.convertValue(commands.get(identity.subject(), id), Details.class);
  }

  public record LinkReinspection(@Positive long expectedVersion, @NotNull UUID revisionId) {}

  @GetMapping("/{id}/reinspection-candidates")
  @Operation(summary = "Consultar reinspeções concluídas e conformes compatíveis com a NC")
  public List<ReinspectionCandidate> candidates(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @RequestParam(defaultValue = "100") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return commands.reinspectionCandidates(identity.subject(), id, limit, offset).stream()
        .map(row -> json.convertValue(row, ReinspectionCandidate.class))
        .toList();
  }

  @PostMapping("/{id}/reinspections")
  @Operation(summary = "Vincular resultado de reinspeção sem resolver automaticamente a NC")
  public Details link(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @Valid @RequestBody LinkReinspection command) {
    return json.convertValue(
        commands.linkReinspection(
            identity.subject(), id, command.expectedVersion(), command.revisionId()),
        Details.class);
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
            request.startedAt(),
            request.absenceReason(),
            null),
        Details.class);
  }

  @PostMapping(value = "/{id}/submit", consumes = "multipart/form-data")
  @Operation(summary = "Submeter correção com foto verificada para decisão independente")
  public Details submitEvidence(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @RequestParam @Positive long expectedVersion,
      @RequestParam String description,
      @RequestParam Instant startedAt,
      @RequestParam UUID evidenceId,
      @RequestParam(required = false) String absenceReason,
      @RequestPart("file") org.springframework.web.multipart.MultipartFile file)
      throws java.io.IOException {
    return json.convertValue(
        commands.submit(
            identity.subject(),
            id,
            expectedVersion,
            description,
            startedAt,
            absenceReason,
            new TreatmentCommands.CorrectionFile(
                evidenceId,
                file.getOriginalFilename(),
                file.getContentType(),
                null,
                file.getBytes())),
        Details.class);
  }

  @GetMapping(
      value = "/{id}/evidence/{evidenceId}",
      produces = {"image/png", "image/jpeg"})
  @Operation(summary = "Baixar evidência preservada da correção autorizada")
  @io.swagger.v3.oas.annotations.responses.ApiResponse(
      responseCode = "200",
      description = "Imagem preservada",
      content = {
        @io.swagger.v3.oas.annotations.media.Content(
            mediaType = "image/png",
            schema =
                @io.swagger.v3.oas.annotations.media.Schema(type = "string", format = "binary")),
        @io.swagger.v3.oas.annotations.media.Content(
            mediaType = "image/jpeg",
            schema =
                @io.swagger.v3.oas.annotations.media.Schema(type = "string", format = "binary"))
      })
  public org.springframework.http.ResponseEntity<byte[]> evidence(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @PathVariable UUID evidenceId) {
    var file = commands.evidence(identity.subject(), id, evidenceId);
    return org.springframework.http.ResponseEntity.ok()
        .contentType(org.springframework.http.MediaType.parseMediaType(file.contentType()))
        .header(
            "Content-Disposition",
            org.springframework.http.ContentDisposition.attachment()
                .filename(file.name(), java.nio.charset.StandardCharsets.UTF_8)
                .build()
                .toString())
        .header("ETag", "\"" + file.sha256() + "\"")
        .body(file.content());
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
