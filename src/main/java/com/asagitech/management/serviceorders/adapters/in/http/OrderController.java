package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;
import com.asagitech.management.serviceorders.adapters.in.http.OrderResponses.*;
import com.asagitech.management.serviceorders.application.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Ordens de serviço")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/service-orders")
public class OrderController {

  public record CreateOrder(@NotNull UUID id, @NotNull UUID equipmentId) {}

  public record CancelOrder(
      @Positive long expectedVersion, @NotBlank @Size(max = 2000) String reason) {}

  public record Execution(@Positive long expectedVersion) {}

  @PostMapping("/{id}/start")
  @Operation(summary = "Iniciar inspeção com responsável e horário central")
  public OrderDetails start(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID id,
      @Valid @RequestBody Execution command) {
    return orders.start(actor.subject(), id, command.expectedVersion());
  }

  @PostMapping("/{id}/complete")
  @Operation(summary = "Concluir inspeção após confirmação da revisão corrente")
  public OrderDetails complete(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID id,
      @Valid @RequestBody Execution command) {
    return orders.complete(actor.subject(), id, command.expectedVersion());
  }

  private final OrderService orders;

  private final tools.jackson.databind.ObjectMapper json;

  public OrderController(OrderService orders, tools.jackson.databind.ObjectMapper json) {
    this.json = json;
    this.orders = orders;
  }

  @PostMapping
  @Operation(
      summary = "Abrir ordem de serviço",
      description = "Requer escopo orders:write e autorização contextual quando aplicável.")
  public OrderDetails create(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @Valid @RequestBody CreateOrder request) {
    return orders.create(identity.subject(), request.id(), request.equipmentId());
  }

  @GetMapping("/{id}")
  @Operation(
      summary = "Consultar ordem de serviço",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public OrderDetails get(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id) {
    return orders.get(identity.subject(), id);
  }

  @GetMapping("/{id}/history")
  @Operation(
      summary = "Consultar histórico da ordem",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public History history(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id) {
    return json.convertValue(orders.history(identity.subject(), id), History.class);
  }

  @GetMapping
  @Operation(
      summary = "Listar ordens por frente",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public org.springframework.http.ResponseEntity<List<OrderDetails>> list(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @RequestParam UUID workFrontId,
      @RequestParam(required = false) UUID equipmentId,
      @RequestParam(required = false)
          com.asagitech.management.serviceorders.domain.ServiceOrder.Status status,
      @RequestParam(required = false) java.time.Instant from,
      @RequestParam(required = false) java.time.Instant to,
      @RequestParam(required = false) String q,
      @RequestParam(defaultValue = "oldest") String sort,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    var page =
        orders.search(
            identity.subject(), workFrontId, equipmentId, status, from, to, q, sort, limit, offset);
    return org.springframework.http.ResponseEntity.ok()
        .header("X-Total-Count", Long.toString(page.total()))
        .header("X-Limit", Integer.toString(page.limit()))
        .header("X-Offset", Integer.toString(page.offset()))
        .header("X-Has-Next", Boolean.toString(page.hasNext()))
        .body(page.items());
  }

  @PostMapping("/{id}/cancel")
  @Operation(
      summary = "Cancelar ordem com motivo e versão",
      description = "Requer escopo orders:write e autorização contextual quando aplicável.")
  public OrderDetails cancel(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @Valid @RequestBody CancelOrder request) {
    return orders.cancel(identity.subject(), id, request.expectedVersion(), request.reason());
  }
}
