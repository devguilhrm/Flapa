package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;

import com.asagitech.management.serviceorders.application.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.context.annotation.Profile;

import org.springframework.web.bind.annotation.*;

@Tag(name = "Conclusão e confirmação")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/service-orders/revisions")
public class CompletionController {
  public record SealRequest(
      @Positive long expectedVersion,
      @NotNull @Size(max = 500) List<CompletionRepository.Finding> findings) {}

  public record Confirmation(@NotBlank String hash, @NotBlank @Size(max = 2000) String intention) {}

  private final CompletionService completion;

  public CompletionController(CompletionService completion) {
    this.completion = completion;
  }

  @PostMapping("/{id}/seal")
  @Operation(
      summary = "Selar revisão e materializar não conformidades",
      description =
          "Requer escopo orders:write e autorização contextual. Reenvio do mesmo autor,"
              + " versão-base e classificações recupera a selagem sem novo evento.")
  public RevisionDetails seal(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @Valid @RequestBody SealRequest request) {
    return completion.seal(
        identity.subject(), id, request.expectedVersion(), request.findings());
  }

  @PostMapping("/{id}/confirmations")
  @Operation(
      summary = "Confirmar hash e intenção de concordância",
      description = "Requer escopo orders:write e autorização contextual quando aplicável.")
  public RevisionDetails confirm(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID id,
      @Valid @RequestBody Confirmation request) {
    return completion.confirm(identity.subject(), id, request.hash(), request.intention());
  }
}
