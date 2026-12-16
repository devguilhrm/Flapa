package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;
import com.asagitech.management.serviceorders.application.PreparationService;
import com.asagitech.management.serviceorders.domain.InspectionPreparation;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Revisões")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/service-orders/revisions/{revisionId}/preparation")
public class PreparationController {
  public record RecordPreparation(
      @NotNull(message = "Informe a identidade do comando.") UUID id,
      @Positive(message = "Informe uma versão-base positiva.") long expectedVersion,
      @Size(max = 200, message = "Local admite até 200 caracteres.") String location,
      @Size(max = 200, message = "Operador admite até 200 caracteres.") String operator,
      @Size(max = 4000, message = "Observação admite até 4000 caracteres.") String notes,
      @DecimalMin(value = "0", message = "Leitura não pode ser negativa.")
          @Digits(
              integer = 16,
              fraction = 2,
              message = "Horímetro admite 16 dígitos inteiros e duas casas decimais.")
          BigDecimal hourMeter,
      @DecimalMin(value = "0", message = "Leitura não pode ser negativa.")
          @Digits(
              integer = 18,
              fraction = 0,
              message = "Hodômetro admite até 18 dígitos inteiros, sem fração.")
          BigDecimal odometer,
      Instant observedAt,
      @Size(max = 4000) String correctionReason) {}

  private final PreparationService preparations;

  public PreparationController(PreparationService preparations) {
    this.preparations = preparations;
  }

  @PostMapping
  @Operation(
      summary = "Registrar preparação e leituras com versão",
      description =
          "Requer orders:write, ator autorizado e revisão em rascunho; replay conserva recibo"
              + " original.")
  public PreparationService.Receipt record(
      @Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID revisionId,
      @Valid @RequestBody RecordPreparation request) {
    return preparations.record(
        actor.subject(),
        revisionId,
        request.id(),
        request.expectedVersion(),
        new InspectionPreparation(
            request.location(),
            request.operator(),
            request.notes(),
            request.hourMeter(),
            request.odometer(),
            request.observedAt()),
        request.correctionReason());
  }
}
