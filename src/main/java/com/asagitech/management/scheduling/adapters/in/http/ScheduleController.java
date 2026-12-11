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
      @NotNull Instant endsAt) {}

  public record Fulfill(@Positive long expectedVersion, @NotNull UUID orderId) {}

  public record Cancel(@Positive long expectedVersion, @NotBlank @Size(max = 4000) String reason) {}

  private final ScheduleService service;

  public ScheduleController(ScheduleService service) {
    this.service = service;
  }

  @PostMapping
  @Operation(
      summary = "Reservar equipamento e responsável",
      description = "Requer escopo orders:write e autorização contextual quando aplicável.")
  public Reservation reserve(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @Valid @RequestBody Reserve body) {
    return service.reserve(
        identity.subject(),
        body.id(),
        body.equipmentId(),
        body.responsibleId(),
        body.startsAt(),
        body.endsAt());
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

  @GetMapping
  @Operation(
      summary = "Consultar agenda por frente e período",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<Reservation> list(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @RequestParam UUID workFrontId,
      @RequestParam Instant from,
      @RequestParam Instant to,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return service.list(identity.subject(), workFrontId, from, to, limit, offset);
  }
}
