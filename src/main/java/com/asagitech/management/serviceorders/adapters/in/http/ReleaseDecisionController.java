package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.fleet.api.EquipmentReleaseDecisions;
import com.asagitech.management.platform.api.HttpActor;
import com.asagitech.management.serviceorders.application.ReleaseDecisionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/service-orders/revisions")
public class ReleaseDecisionController {
  public record Command(
      @NotNull UUID id,
      @Positive long expectedEquipmentVersion,
      @NotNull Boolean released,
      @NotBlank @Size(max = 4000) String reason) {}

  private final ReleaseDecisionService service;

  public ReleaseDecisionController(ReleaseDecisionService service) {
    this.service = service;
  }

  @PostMapping("/{id}/release-decisions")
  @io.swagger.v3.oas.annotations.Operation(
      summary = "Registrar liberação ou bloqueio com revisão de fundamento")
  public EquipmentReleaseDecisions.Decision decide(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID id,
      @Valid @RequestBody Command command) {
    return service.decide(
        actor.subject(),
        id,
        command.id(),
        command.expectedEquipmentVersion(),
        command.released(),
        command.reason());
  }
}
