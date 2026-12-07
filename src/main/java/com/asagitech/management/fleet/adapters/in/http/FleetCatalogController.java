package com.asagitech.management.fleet.adapters.in.http;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.fleet.application.EquipmentService;
import com.asagitech.management.fleet.application.FleetCatalogCommands;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class FleetCatalogController {
  private final FleetCatalogCommands commands;
  private final AccessPolicy access;
  private final EquipmentService equipment;

  public FleetCatalogController(
      FleetCatalogCommands commands, AccessPolicy access, EquipmentService equipment) {
    this.commands = commands;
    this.access = access;
    this.equipment = equipment;
  }

  @PostMapping("/manufacturers")
  @Operation(
      summary = "Cadastrar fabricante",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void manufacturer(
      @org.springframework.security.core.annotation.AuthenticationPrincipal
          org.springframework.security.oauth2.jwt.Jwt identity,
      @RequestBody FleetCatalogCommands.NamedEntity value) {
    access.actor(identity.getSubject());
    commands.createManufacturer(value);
  }

  @PostMapping("/categories")
  @Operation(
      summary = "Cadastrar categoria",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void category(
      @org.springframework.security.core.annotation.AuthenticationPrincipal
          org.springframework.security.oauth2.jwt.Jwt identity,
      @RequestBody FleetCatalogCommands.NamedEntity value) {
    access.actor(identity.getSubject());
    commands.createCategory(value);
  }

  @PostMapping("/models")
  @Operation(
      summary = "Cadastrar modelo de equipamento",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void model(
      @org.springframework.security.core.annotation.AuthenticationPrincipal
          org.springframework.security.oauth2.jwt.Jwt identity,
      @RequestBody FleetCatalogCommands.Model value) {
    access.actor(identity.getSubject());
    commands.createModel(value);
  }

  @PostMapping("/equipment")
  @Operation(
      summary = "Cadastrar equipamento com lotação inicial",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void equipment(
      @org.springframework.security.core.annotation.AuthenticationPrincipal
          org.springframework.security.oauth2.jwt.Jwt identity,
      @RequestBody FleetCatalogCommands.Equipment value) {
    equipment.create(
        identity.getSubject(),
        value.id(),
        value.modelId(),
        value.workFrontId(),
        value.fleetNumber());
  }
}
