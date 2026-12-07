package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.serviceorders.application.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Ordens de serviço")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/service-orders")
public class OrderController {
  public record CreateOrder(@NotNull UUID id, @NotNull UUID equipmentId) {}

  public record CancelOrder(
      @Positive long expectedVersion, @NotBlank @Size(max = 2000) String reason) {}

  private final OrderService orders;

  public OrderController(OrderService orders) {
    this.orders = orders;
  }

  @PostMapping
  @Operation(
      summary = "Abrir ordem de serviço",
      description = "Requer escopo orders:write e autorização contextual quando aplicável.")
  public OrderDetails create(
      @AuthenticationPrincipal Jwt identity, @Valid @RequestBody CreateOrder request) {
    return orders.create(identity.getSubject(), request.id(), request.equipmentId());
  }

  @GetMapping("/{id}")
  @Operation(
      summary = "Consultar ordem de serviço",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public OrderDetails get(@AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    return orders.get(identity.getSubject(), id);
  }

  @GetMapping("/{id}/history")
  @Operation(
      summary = "Consultar histórico da ordem",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public java.util.Map<String, Object> history(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    return orders.history(identity.getSubject(), id);
  }

  @GetMapping
  @Operation(
      summary = "Listar ordens por frente",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<OrderDetails> list(
      @AuthenticationPrincipal Jwt identity,
      @RequestParam UUID workFrontId,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return orders.list(identity.getSubject(), workFrontId, limit, offset);
  }

  @PostMapping("/{id}/cancel")
  @Operation(
      summary = "Cancelar ordem com motivo e versão",
      description = "Requer escopo orders:write e autorização contextual quando aplicável.")
  public OrderDetails cancel(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID id,
      @Valid @RequestBody CancelOrder request) {
    return orders.cancel(identity.getSubject(), id, request.expectedVersion(), request.reason());
  }
}
