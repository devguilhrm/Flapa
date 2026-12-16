package com.asagitech.management.fleet.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;

import com.asagitech.management.fleet.adapters.in.http.FleetResponses.*;
import com.asagitech.management.fleet.application.*;
import com.asagitech.management.fleet.domain.Equipment;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;

import org.springframework.web.bind.annotation.*;

/** Comandos explícitos de frota; identidade resolvida pela borda HTTP conforme o perfil operacional. */
@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog/equipment")
public class EquipmentController {
  public record Edit(long expectedVersion, UUID modelId, String fleetNumber,
      com.asagitech.management.fleet.domain.EquipmentIdentification identification) {}

  public record Transfer(long expectedVersion, UUID workFrontId, String reason) {}

  public record LifecycleChange(long expectedVersion, String reason) {}

  public record OperationalStateChange(long expectedVersion, String reason,
      Equipment.Availability availability, Equipment.Operation operation) {}

  private final EquipmentService service;

  private final tools.jackson.databind.ObjectMapper json;

  public EquipmentController(EquipmentService service, tools.jackson.databind.ObjectMapper json) {
    this.json = json;
    this.service = service;
  }

  @GetMapping("/references/{kind}")
  @Operation(summary = "Listar fabricantes, categorias ou modelos")
  public List<Reference> references(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable String kind,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return service.references(identity.subject(), kind, limit, offset).stream()
        .map(row -> json.convertValue(row, Reference.class))
        .toList();
  }

  @GetMapping("/{id}/history")
  @Operation(summary = "Consultar histórico de alterações do equipamento")
  public List<HistoryEvent> audit(@io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id) {
    return service.audit(identity.subject(), id).stream()
        .map(row -> json.convertValue(row, HistoryEvent.class))
        .toList();
  }

  @GetMapping("/{id}")
  @Operation(summary = "Consultar equipamento autorizado")
  public Equipment get(@io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id) {
    return service.get(identity.subject(), id);
  }

  @GetMapping("/{id}/allocations")
  @Operation(summary = "Consultar lotações autorizadas do equipamento")
  public List<EquipmentRepository.Allocation> history(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id) {
    return service.history(identity.subject(), id);
  }

  @PostMapping("/{id}/edit")
  @Operation(summary = "Editar equipamento com versão-base")
  public Equipment edit(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id, @RequestBody Edit body) {
    return service.edit(
        identity.subject(), id, body.expectedVersion(), body.modelId(), body.fleetNumber(), body.identification());
  }

  @PostMapping("/{id}/transfer")
  @Operation(summary = "Transferir equipamento entre frentes autorizadas")
  public Equipment transfer(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id, @RequestBody Transfer body) {
    return service.transfer(identity.subject(), id, body.expectedVersion(), body.workFrontId(), body.reason());
  }

  @PostMapping("/{id}/deactivate")
  @Operation(summary = "Baixar equipamento preservando histórico")
  public Equipment deactivate(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id, @RequestBody LifecycleChange body) {
    return service.deactivate(identity.subject(), id, body.expectedVersion(), body.reason());
  }

  @PostMapping("/{id}/operational-state")
  @Operation(summary = "Registrar disponibilidade ou operação com motivo e versão-base")
  public Equipment declareState(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id, @RequestBody OperationalStateChange body) {
    return service.declareState(identity.subject(), id, body.expectedVersion(), body.availability(),
        body.operation(), body.reason());
  }

  @PostMapping("/{id}/reactivate")
  @Operation(summary = "Reativar equipamento preservando histórico e lotação")
  public Equipment reactivate(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id, @RequestBody LifecycleChange body) {
    return service.reactivate(identity.subject(), id, body.expectedVersion(), body.reason());
  }
}
