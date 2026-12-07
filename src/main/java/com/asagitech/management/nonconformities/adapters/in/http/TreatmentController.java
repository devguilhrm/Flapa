package com.asagitech.management.nonconformities.adapters.in.http;

import com.asagitech.management.nonconformities.api.TreatmentCommands;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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

  public TreatmentController(TreatmentCommands commands) {
    this.commands = commands;
  }

  @GetMapping("/{id}")
  @Operation(
      summary = "Consultar não conformidade",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public Map<String, Object> get(@AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    return commands.get(identity.getSubject(), id);
  }

  @PostMapping("/{id}/assign")
  @Operation(
      summary = "Atribuir responsável e prazo",
      description =
          "Requer escopo maintenance:supervise e autorização contextual quando aplicável.")
  public Map<String, Object> assign(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID id,
      @Valid @RequestBody Assign request) {
    return commands.assign(
        identity.getSubject(),
        id,
        request.expectedVersion(),
        request.responsibleId(),
        request.deadline());
  }

  @PostMapping("/{id}/submit")
  @Operation(
      summary = "Submeter intervenção para verificação",
      description = "Requer escopo maintenance:write e autorização contextual quando aplicável.")
  public Map<String, Object> submit(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID id,
      @Valid @RequestBody Submit request) {
    return commands.submit(
        identity.getSubject(),
        id,
        request.expectedVersion(),
        request.description(),
        request.startedAt());
  }

  @PostMapping("/{id}/review")
  @Operation(
      summary = "Aprovar ou reprovar ciclo com outro verificador",
      description =
          "Requer escopo maintenance:supervise e autorização contextual quando aplicável.")
  public Map<String, Object> review(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID id,
      @Valid @RequestBody Review request) {
    return commands.review(
        identity.getSubject(),
        id,
        request.expectedVersion(),
        request.cycleId(),
        request.approved(),
        request.observation());
  }
}
