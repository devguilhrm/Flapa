package com.asagitech.management.notifications.adapters.in.http;

import com.asagitech.management.notifications.adapters.in.http.NotificationResponses.*;
import com.asagitech.management.notifications.application.NotificationQueries;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Notificações")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/notifications")
public class NotificationController {
  private final NotificationQueries queries;

  private final tools.jackson.databind.ObjectMapper json;

  public NotificationController(
      NotificationQueries queries, tools.jackson.databind.ObjectMapper json) {
    this.json = json;
    this.queries = queries;
  }

  @GetMapping
  @Operation(
      summary = "Listar notificações privadas",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<Notification> list(
      @AuthenticationPrincipal Jwt identity,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return queries.list(identity.getSubject(), limit, offset).stream()
        .map(row -> json.convertValue(row, Notification.class))
        .toList();
  }

  @PostMapping("/{id}/read")
  @Operation(
      summary = "Marcar notificação como lida",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public void read(@AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    queries.markRead(identity.getSubject(), id);
  }
}
