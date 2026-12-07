package com.asagitech.management.access.adapters.in.http;

import com.asagitech.management.access.application.AccessAdministration;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class AccessCatalogController {
  private final AccessAdministration commands;

  public AccessCatalogController(AccessAdministration commands) {
    this.commands = commands;
  }

  @PostMapping("/users")
  @Operation(
      summary = "Cadastrar usuário externo",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void user(@RequestBody AccessAdministration.User user) {
    commands.createUser(user);
  }

  @PostMapping("/work-fronts")
  @Operation(
      summary = "Cadastrar frente de trabalho",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void front(@RequestBody AccessAdministration.WorkFront front) {
    commands.createWorkFront(front);
  }

  @PostMapping("/users/{userId}/work-fronts/{frontId}")
  @Operation(
      summary = "Associar usuário à frente",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void grant(@PathVariable UUID userId, @PathVariable UUID frontId) {
    commands.grantWorkFront(userId, frontId);
  }
}
