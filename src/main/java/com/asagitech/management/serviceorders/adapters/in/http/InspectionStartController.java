package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;
import com.asagitech.management.serviceorders.application.InspectionStartService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/service-orders/inspections")
public class InspectionStartController {
  public record Start(@NotNull UUID id, @NotNull UUID revisionId,
      @NotNull UUID equipmentId, @NotNull UUID checklistVersionId) {}
  private final InspectionStartService service;
  public InspectionStartController(InspectionStartService service) { this.service = service; }
  @PostMapping
  @Operation(summary = "Iniciar inspeção avulsa atomicamente com identidades estáveis")
  public InspectionStartService.Receipt start(HttpActor actor, @Valid @RequestBody Start command) {
    return service.start(actor.subject(), command.id(), command.revisionId(), command.equipmentId(), command.checklistVersionId());
  }
}
