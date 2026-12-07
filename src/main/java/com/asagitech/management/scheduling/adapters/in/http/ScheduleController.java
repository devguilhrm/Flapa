package com.asagitech.management.scheduling.adapters.in.http;

import com.asagitech.management.scheduling.application.*;
import com.asagitech.management.scheduling.application.ScheduleRepository.Reservation;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/schedule")
public class ScheduleController {
  public record Reserve(
      @NotNull UUID id,
      @NotNull UUID equipmentId,
      @NotNull UUID responsibleId,
      @NotNull Instant startsAt,
      @NotNull Instant endsAt) {}

  public record Fulfill(@Positive long expectedVersion, @NotNull UUID orderId) {}

  public record Cancel(@Positive long expectedVersion, @NotBlank @Size(max = 4000) String reason) {}

  private final ScheduleService service;

  public ScheduleController(ScheduleService service) {
    this.service = service;
  }

  @PostMapping
  public Reservation reserve(
      @AuthenticationPrincipal Jwt identity, @Valid @RequestBody Reserve body) {
    return service.reserve(
        identity.getSubject(),
        body.id(),
        body.equipmentId(),
        body.responsibleId(),
        body.startsAt(),
        body.endsAt());
  }

  @PostMapping("/{id}/fulfill")
  public Reservation fulfill(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID id,
      @Valid @RequestBody Fulfill body) {
    return service.fulfill(identity.getSubject(), id, body.expectedVersion(), body.orderId());
  }

  @PostMapping("/{id}/cancel")
  public Reservation cancel(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID id,
      @Valid @RequestBody Cancel body) {
    return service.cancel(identity.getSubject(), id, body.expectedVersion(), body.reason());
  }

  @GetMapping
  public List<Reservation> list(
      @AuthenticationPrincipal Jwt identity,
      @RequestParam UUID workFrontId,
      @RequestParam Instant from,
      @RequestParam Instant to,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return service.list(identity.getSubject(), workFrontId, from, to, limit, offset);
  }
}
