package com.asagitech.management.fleet.adapters.in.http;
import com.asagitech.management.fleet.api.MeterConfiguration;
import com.asagitech.management.fleet.application.ModelMeterPolicyService;
import com.asagitech.management.platform.api.HttpActor;
import io.swagger.v3.oas.annotations.Operation;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;
@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog/models/{modelId}/meter-policy")
public class ModelMeterPolicyController {
  private final ModelMeterPolicyService service;
  public ModelMeterPolicyController(ModelMeterPolicyService service) {this.service=service;}
  public record Command(UUID id,long expectedVersion,MeterConfiguration.Mode hourMeter,MeterConfiguration.Mode odometer,String reason) {}
  @GetMapping
  @Operation(summary="Consultar aplicabilidade atual dos medidores do modelo")
  public MeterConfiguration current(@io.swagger.v3.oas.annotations.Parameter(hidden=true) HttpActor identity,@PathVariable UUID modelId) {
    return service.current(identity.subject(),modelId);
  }
  @PostMapping
  @Operation(summary="Registrar aplicabilidade versionada dos medidores pelo gestor")
  public MeterConfiguration record(@io.swagger.v3.oas.annotations.Parameter(hidden=true) HttpActor identity,@PathVariable UUID modelId,@RequestBody Command c) {
    return service.record(identity.subject(),modelId,c.id(),c.expectedVersion(),c.hourMeter(),c.odometer(),c.reason());
  }
}
