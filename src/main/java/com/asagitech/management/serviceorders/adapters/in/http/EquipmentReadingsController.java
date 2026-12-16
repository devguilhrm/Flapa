package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;
import com.asagitech.management.serviceorders.application.PreparationRepository;
import com.asagitech.management.serviceorders.application.PreparationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import java.util.List;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/service-orders/equipment")
public class EquipmentReadingsController {
  private final PreparationService preparations;

  public EquipmentReadingsController(PreparationService preparations) {
    this.preparations = preparations;
  }

  @GetMapping("/{equipmentId}/readings")
  @Operation(summary = "Consultar últimas leituras autorizadas por instante declarado")
  public List<PreparationRepository.Reading> readings(
      @Parameter(hidden = true) HttpActor actor, @PathVariable UUID equipmentId) {
    return preparations.latestReadings(actor.subject(), equipmentId);
  }
}
