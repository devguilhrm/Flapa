package com.asagitech.management.notifications.adapters.in.http;

import com.asagitech.management.notifications.application.NotificationQueries;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/notifications")
public class NotificationController {
  private final NotificationQueries queries;

  public NotificationController(NotificationQueries queries) {
    this.queries = queries;
  }

  @GetMapping
  public List<Map<String, Object>> list(
      @AuthenticationPrincipal Jwt identity,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return queries.list(identity.getSubject(), limit, offset);
  }

  @PostMapping("/{id}/read")
  public void read(@AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    queries.markRead(identity.getSubject(), id);
  }
}
