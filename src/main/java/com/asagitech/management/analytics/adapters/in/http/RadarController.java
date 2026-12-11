package com.asagitech.management.analytics.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;

import com.asagitech.management.analytics.application.RadarService;
import com.asagitech.management.analytics.domain.RadarMetrics.*;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.context.annotation.Profile;

import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/indicators/radar")
public class RadarController {
  public record CauseInput(@NotBlank @Size(max = 160) String name, @Positive long quantity) {}

  public record Input(
      @NotNull UUID id,
      @NotNull UUID equipmentId,
      @NotBlank String period,
      @NotNull @PositiveOrZero Double operatingHours,
      @NotNull @PositiveOrZero Double repairHours,
      @NotNull @PositiveOrZero Long resolvedFailures,
      @NotBlank @Size(max = 2000) String sourceReference,
      @NotNull @Size(max = 1000) List<@NotNull @Valid CauseInput> causes) {}

  private final RadarService service;

  public RadarController(RadarService service) {
    this.service = service;
  }

  @PostMapping("/records")
  @Operation(
      summary = "Registrar totais mensais declarados do radar",
      description =
          "Requer maintenance:supervise e acesso ao equipamento. UUID idempotente; uma amostra"
              + " imutavel por equipamento/mes.")
  public Entry record(@io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor jwt, @Valid @RequestBody Input input) {
    return service.record(
        jwt.subject(),
        new Sample(
            input.id(),
            input.equipmentId(),
            input.period(),
            input.operatingHours(),
            input.repairHours(),
            input.resolvedFailures(),
            input.sourceReference(),
            input.causes().stream().map(c -> new Cause(c.name(), c.quantity())).toList()));
  }

  @GetMapping("/records/{id}")
  @Operation(
      summary = "Consultar origem da amostra do radar",
      description = "Requer orders:read e acesso a frente historica.")
  public Entry get(@io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor jwt, @PathVariable UUID id) {
    return service.get(jwt.subject(), id);
  }

  @GetMapping
  @Operation(
      summary = "Consultar radar central",
      description =
          "Requer orders:read. Janela mensal [from,to), horizonte em horas; R(t) assume taxa"
              + " constante. Dados declarados, sem exemplos locais.")
  public Result calculate(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor jwt,
      @RequestParam UUID workFrontId,
      @RequestParam String from,
      @RequestParam String to,
      @RequestParam(required = false) UUID equipmentId,
      @RequestParam(defaultValue = "24") double horizonHours) {
    return service.calculate(jwt.subject(), workFrontId, equipmentId, from, to, horizonHours);
  }
}
