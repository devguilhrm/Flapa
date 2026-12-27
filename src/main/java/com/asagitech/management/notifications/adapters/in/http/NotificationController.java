package com.asagitech.management.notifications.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;

import com.asagitech.management.notifications.adapters.in.http.NotificationResponses.*;
import com.asagitech.management.notifications.application.NotificationQueries;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.*;
import org.springframework.context.annotation.Profile;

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
  public org.springframework.http.ResponseEntity<List<Notification>> list(
      @io.swagger.v3.oas.annotations.Parameter(hidden=true) HttpActor identity,
      @RequestParam(required=false) UUID workFrontId,@RequestParam(required=false) Boolean unread,
      @RequestParam(required=false) String type,@RequestParam(required=false) String severity,
      @RequestParam(required=false) java.time.Instant from,@RequestParam(required=false) java.time.Instant to,
      @RequestParam(defaultValue="50") int limit,@RequestParam(defaultValue="0") int offset) {
    var page=queries.search(identity.subject(),new com.asagitech.management.notifications.application.NotificationFilter(workFrontId,unread,type,severity,from,to,limit,offset));
    return org.springframework.http.ResponseEntity.ok().header("X-Total-Count",Long.toString(page.total()))
      .header("X-Unread-Count",Long.toString(page.unreadTotal())).header("X-Limit",Integer.toString(limit))
      .header("X-Offset",Integer.toString(offset)).header("X-Has-Next",Boolean.toString(page.hasNext()))
      .body(page.items().stream().map(row->json.convertValue(row,Notification.class)).toList());
  }
  @GetMapping("/summary") @Operation(summary="Consultar resumo interno das inspeções centrais autorizadas")
  public com.asagitech.management.notifications.application.InspectionSummary summary(
      @io.swagger.v3.oas.annotations.Parameter(hidden=true) HttpActor actor,@RequestParam UUID workFrontId) {
    return queries.summary(actor.subject(),workFrontId);
  }

  @PostMapping("/{id}/read")
  @Operation(
      summary = "Marcar notificação como lida",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public void read(@io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id) {
    queries.markRead(identity.subject(), id);
  }
}
