package com.asagitech.management.fleet.adapters.in.http;

import com.asagitech.management.fleet.api.EquipmentReleaseDecisions;
import com.asagitech.management.platform.api.HttpActor;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog/equipment")
public class EquipmentReleaseController {
  private final EquipmentReleaseDecisions decisions;

  public EquipmentReleaseController(EquipmentReleaseDecisions decisions) {
    this.decisions = decisions;
  }

  @GetMapping("/{id}/release")
  @io.swagger.v3.oas.annotations.Operation(
      summary = "Consultar situação efetiva de uso e histórico de decisões")
  public EquipmentReleaseDecisions.Status status(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID id,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return decisions.status(actor.subject(), id, limit, offset);
  }
}
