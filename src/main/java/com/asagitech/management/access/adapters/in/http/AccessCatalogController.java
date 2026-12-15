package com.asagitech.management.access.adapters.in.http;

import com.asagitech.management.access.application.AccessAdministration;
import com.asagitech.management.access.application.AccessAdministrationService;
import com.asagitech.management.platform.api.HttpActor;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class AccessCatalogController {
  private final AccessAdministrationService commands;

  public AccessCatalogController(AccessAdministrationService commands) {
    this.commands = commands;
  }

  @PostMapping("/users")
  @Operation(
      summary = "Cadastrar usuário externo",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void user(HttpActor actor, @RequestBody AccessAdministration.User user) {
    commands.createUser(actor.subject(),user);
  }

  @PostMapping("/work-fronts")
  @Operation(
      summary = "Cadastrar frente de trabalho",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void front(HttpActor actor, @RequestBody AccessAdministration.WorkFront front) {
    commands.createWorkFront(actor.subject(),front);
  }

  @PostMapping("/users/{userId}/work-fronts/{frontId}")
  @Operation(
      summary = "Associar usuário à frente",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void grant(HttpActor actor, @PathVariable UUID userId, @PathVariable UUID frontId) {
    commands.grantWorkFront(actor.subject(),userId,frontId);
  }
}
