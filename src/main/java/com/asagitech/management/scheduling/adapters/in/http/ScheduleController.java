package com.asagitech.management.scheduling.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;
import com.asagitech.management.scheduling.application.*;
import com.asagitech.management.scheduling.application.ScheduleRepository.Reservation;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Agenda")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/schedule")
public class ScheduleController {

  public record Reserve(
      @NotNull UUID id,
      @NotNull UUID equipmentId,
      @NotNull UUID responsibleId,
      @NotNull Instant startsAt,
      @NotNull Instant endsAt,
      UUID checklistVersionId,
      @Size(max = 160) String operator,
      UUID nonconformityId) {}

  public record Fulfill(@Positive long expectedVersion, @NotNull UUID orderId) {}

  public record Start(@Positive long expectedVersion, @NotNull UUID checklistVersionId) {}

  @PostMapping("/{id}/start")
  @Operation(summary = "Iniciar inspeção vinculada à programação")
  public ScheduleRepository.Execution start(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID id,
      @Valid @RequestBody Start command) {
    return service.start(
        actor.subject(), id, command.expectedVersion(), command.checklistVersionId());
  }

  @GetMapping("/{id}/execution")
  @Operation(summary = "Consultar execução iniciada pela programação")
  public org.springframework.http.ResponseEntity<ScheduleRepository.Execution> execution(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID id) {
    return service
        .execution(actor.subject(), id)
        .map(org.springframework.http.ResponseEntity::ok)
        .orElseGet(() -> org.springframework.http.ResponseEntity.noContent().build());
  }

  public record Cancel(@Positive long expectedVersion, @NotBlank @Size(max = 4000) String reason) {}

  public record Execution(
      @NotNull UUID equipmentId, UUID checklistVersionId, @Size(max = 160) String operator) {}

  public record Reschedule(
      @Positive long expectedVersion,
      @NotNull UUID responsibleId,
      @NotNull Instant startsAt,
      @NotNull Instant endsAt,
      @NotBlank @Size(max = 4000) String reason,
      @Valid Execution execution) {}

  public record CancellationRequest(
      @NotNull UUID id,
      @Positive long expectedVersion,
      @NotBlank @Size(max = 4000) String reason) {}

  public record CancellationDecision(
      @Positive long expectedVersion,
      boolean approved,
      @NotBlank @Size(max = 4000) String reason) {}

  @GetMapping("/{id}")
  @Operation(summary = "Consultar programação e solicitação corrente")
  public Reservation get(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID id) {
    return service.get(actor.subject(), id);
  }

  @GetMapping("/{id}/history")
  @Operation(summary = "Consultar histórico de programação")
  public List<ScheduleRepository.HistoryEvent> history(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID id) {
    return service.history(actor.subject(), id);
  }

  @PostMapping("/{id}/reschedule")
  @Operation(summary = "Reprogramar com versão e motivo")
  public Reservation reschedule(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID id,
      @Valid @RequestBody Reschedule command) {
    return service.reschedule(
        actor.subject(),
        id,
        command.expectedVersion(),
        command.responsibleId(),
        command.startsAt(),
        command.endsAt(),
        command.reason(),
        command.execution() == null
            ? null
            : new ScheduleExecution(
                command.execution().equipmentId(),
                command.execution().checklistVersionId(),
                command.execution().operator()));
  }

  @PostMapping("/{id}/cancellation-requests")
  @Operation(summary = "Solicitar cancelamento sem cancelar a programação")
  public Reservation requestCancellation(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID id,
      @Valid @RequestBody CancellationRequest command) {
    return service.requestCancellation(
        actor.subject(), id, command.id(), command.expectedVersion(), command.reason());
  }

  @PostMapping("/{id}/cancellation-requests/{requestId}/decision")
  @Operation(summary = "Aceitar ou recusar pedido de cancelamento")
  public Reservation decideCancellation(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID id,
      @PathVariable UUID requestId,
      @Valid @RequestBody CancellationDecision command) {
    return service.decideCancellation(
        actor.subject(),
        id,
        requestId,
        command.expectedVersion(),
        command.approved(),
        command.reason());
  }

  private final ScheduleService service;

  public ScheduleController(ScheduleService service) {
    this.service = service;
  }

  @PostMapping
  @Operation(
      summary = "Reservar equipamento e responsável",
      description = "Requer escopo orders:write e autorização contextual quando aplicável.")
  public Reservation reserve(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @Valid @RequestBody Reserve body) {
    return service.reserve(
        identity.subject(),
        body.id(),
        body.equipmentId(),
        body.responsibleId(),
        body.startsAt(),
        body.endsAt(),
        body.checklistVersionId(),
        body.operator(),
        body.nonconformityId());
  }

  @PostMapping("/{id}/fulfill")
  @Operation(
      summary = "Vincular atendimento à ordem executada",
      description = "Requer escopo orders:write e autorização contextual quando aplicável.")
  public Reservation fulfill(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @Valid @RequestBody Fulfill body) {
    return service.fulfill(identity.subject(), id, body.expectedVersion(), body.orderId());
  }

  @PostMapping("/{id}/cancel")
  @Operation(
      summary = "Cancelar reserva",
      description =
          "Requer escopo orders:write e autorização contextual. Reenvio da mesma"
              + " versão-base e motivo recupera o cancelamento preservado.")
  public Reservation cancel(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @Valid @RequestBody Cancel body) {
    return service.cancel(identity.subject(), id, body.expectedVersion(), body.reason());
  }

  @PostMapping("/{id}/restore")
  @Operation(summary = "Reverter cancelamento com nova versão e motivo")
  public Reservation restore(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @Valid @RequestBody Cancel body) {
    return service.restore(identity.subject(), id, body.expectedVersion(), body.reason());
  }

  @GetMapping
  @Operation(
      summary = "Consultar agenda por frente e período",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<Reservation> list(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @RequestParam UUID workFrontId,
      @RequestParam Instant from,
      @RequestParam Instant to,
      @RequestParam(required = false) UUID responsibleId,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return service.list(identity.subject(), workFrontId, from, to, responsibleId, limit, offset);
  }
}
