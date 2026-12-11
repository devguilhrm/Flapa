package com.asagitech.management.nonconformities.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;

import com.asagitech.management.nonconformities.application.ClassificationCatalog;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;

import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class ClassificationController {
  private final ClassificationCatalog commands;
  private final com.asagitech.management.access.api.AccessPolicy access;

  public ClassificationController(
      ClassificationCatalog commands, com.asagitech.management.access.api.AccessPolicy access) {
    this.commands = commands;
    this.access = access;
  }

  @PostMapping("/components")
  @Operation(
      summary = "Cadastrar componente",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void component(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @RequestBody ClassificationCatalog.NamedEntity value) {
    access.actor(identity.subject());
    commands.createComponent(value);
  }

  @PostMapping("/defect-types")
  @Operation(
      summary = "Cadastrar tipo de defeito",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void defect(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @RequestBody ClassificationCatalog.NamedEntity value) {
    access.actor(identity.subject());
    commands.createDefectType(value);
  }
}
