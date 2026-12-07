package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.serviceorders.application.*;
import com.asagitech.management.serviceorders.application.RevisionDetails.Response;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/service-orders")
public class RevisionController {
  public record CreateRevision(@NotNull UUID id, @NotNull UUID checklistVersionId) {}

  public record SaveAnswers(
      @Positive long expectedVersion,
      @NotNull @Size(min = 1, max = 500) List<@NotNull Response> responses) {}

  private final RevisionService revisions;

  public RevisionController(RevisionService revisions) {
    this.revisions = revisions;
  }

  @PostMapping("/{orderId}/revisions")
  public RevisionDetails create(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID orderId,
      @Valid @RequestBody CreateRevision request) {
    return revisions.create(
        identity.getSubject(), orderId, request.id(), request.checklistVersionId());
  }

  public record Rectify(@NotNull UUID id, @NotBlank @Size(max = 4000) String reason) {}

  @PostMapping("/revisions/{sourceId}/rectifications")
  public RevisionDetails rectify(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID sourceId,
      @Valid @RequestBody Rectify request) {
    return revisions.rectify(identity.getSubject(), sourceId, request.id(), request.reason());
  }

  @GetMapping("/revisions/{id}")
  public RevisionDetails get(@AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    return revisions.get(identity.getSubject(), id);
  }

  @PostMapping("/revisions/{id}/answers")
  public RevisionDetails save(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID id,
      @Valid @RequestBody SaveAnswers request) {
    return revisions.save(
        identity.getSubject(), id, request.expectedVersion(), request.responses());
  }

  @GetMapping("/revisions/{id}/content")
  public Map<String, Object> content(@AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    return revisions.content(identity.getSubject(), id);
  }

  @GetMapping("/revisions/{id}/pending")
  public Map<UUID, List<String>> pending(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    return revisions.pending(identity.getSubject(), id);
  }
}
