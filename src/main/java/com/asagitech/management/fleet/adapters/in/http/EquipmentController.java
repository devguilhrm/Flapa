package com.asagitech.management.fleet.adapters.in.http;

import com.asagitech.management.fleet.adapters.in.http.FleetResponses.*;
import com.asagitech.management.fleet.application.*;
import com.asagitech.management.fleet.domain.Equipment;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

/** Comandos explícitos de frota; identidade sempre vem do JWT. */
@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog/equipment")
public class EquipmentController {
  public record Edit(long expectedVersion, UUID modelId, String fleetNumber) {}

  public record Transfer(long expectedVersion, UUID workFrontId) {}

  public record Deactivate(long expectedVersion, String reason) {}

  private final EquipmentService service;

  private final tools.jackson.databind.ObjectMapper json;

  public EquipmentController(EquipmentService service, tools.jackson.databind.ObjectMapper json) {
    this.json = json;
    this.service = service;
  }

  @GetMapping("/references/{kind}")
  @Operation(summary = "Listar fabricantes, categorias ou modelos")
  public List<Reference> references(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable String kind,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return service.references(identity.getSubject(), kind, limit, offset).stream()
        .map(row -> json.convertValue(row, Reference.class))
        .toList();
  }

  @GetMapping("/{id}/history")
  @Operation(summary = "Consultar histórico de alterações do equipamento")
  public List<HistoryEvent> audit(@AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    return service.audit(identity.getSubject(), id).stream()
        .map(row -> json.convertValue(row, HistoryEvent.class))
        .toList();
  }

  @GetMapping("/{id}")
  @Operation(summary = "Consultar equipamento autorizado")
  public Equipment get(@AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    return service.get(identity.getSubject(), id);
  }

  @GetMapping("/{id}/allocations")
  @Operation(summary = "Consultar lotações autorizadas do equipamento")
  public List<EquipmentRepository.Allocation> history(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    return service.history(identity.getSubject(), id);
  }

  @PostMapping("/{id}/edit")
  @Operation(summary = "Editar equipamento com versão-base")
  public Equipment edit(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID id, @RequestBody Edit body) {
    return service.edit(
        identity.getSubject(), id, body.expectedVersion(), body.modelId(), body.fleetNumber());
  }

  @PostMapping("/{id}/transfer")
  @Operation(summary = "Transferir equipamento entre frentes autorizadas")
  public Equipment transfer(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID id, @RequestBody Transfer body) {
    return service.transfer(identity.getSubject(), id, body.expectedVersion(), body.workFrontId());
  }

  @PostMapping("/{id}/deactivate")
  @Operation(summary = "Baixar equipamento preservando histórico")
  public Equipment deactivate(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID id, @RequestBody Deactivate body) {
    return service.deactivate(identity.getSubject(), id, body.expectedVersion(), body.reason());
  }
}
