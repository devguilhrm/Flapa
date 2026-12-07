package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.serviceorders.application.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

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
  public RevisionDetails seal(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID id,
      @Valid @RequestBody SealRequest request) {
    return completion.seal(
        identity.getSubject(), id, request.expectedVersion(), request.findings());
  }

  @PostMapping("/{id}/confirmations")
  public RevisionDetails confirm(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID id,
      @Valid @RequestBody Confirmation request) {
    return completion.confirm(identity.getSubject(), id, request.hash(), request.intention());
  }
}
