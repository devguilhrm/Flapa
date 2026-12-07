package com.asagitech.management.catalog.adapters.in.http;

import com.asagitech.management.catalog.api.CatalogCommands;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Cadastros")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class CatalogController {
  private final CatalogCommands commands;

  public CatalogController(CatalogCommands commands) {
    this.commands = commands;
  }

  @PostMapping("/users")
  @Operation(
      summary = "Cadastrar usuário externo",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void user(@RequestBody CatalogCommands.User user) {
    commands.createUser(user);
  }

  @PostMapping("/work-fronts")
  @Operation(
      summary = "Cadastrar frente de trabalho",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void front(@RequestBody CatalogCommands.WorkFront front) {
    commands.createWorkFront(front);
  }

  @PostMapping("/users/{userId}/work-fronts/{frontId}")
  @Operation(
      summary = "Associar usuário à frente",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void grant(@PathVariable UUID userId, @PathVariable UUID frontId) {
    commands.grantWorkFront(userId, frontId);
  }

  @PostMapping("/manufacturers")
  @Operation(
      summary = "Cadastrar fabricante",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void manufacturer(@RequestBody CatalogCommands.NamedEntity value) {
    commands.createManufacturer(value);
  }

  @PostMapping("/categories")
  @Operation(
      summary = "Cadastrar categoria",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void category(@RequestBody CatalogCommands.NamedEntity value) {
    commands.createCategory(value);
  }

  @PostMapping("/models")
  @Operation(
      summary = "Cadastrar modelo de equipamento",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void model(@RequestBody CatalogCommands.Model value) {
    commands.createModel(value);
  }

  @PostMapping("/equipment")
  @Operation(
      summary = "Cadastrar equipamento com lotação inicial",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void equipment(@RequestBody CatalogCommands.Equipment value) {
    commands.createEquipment(value);
  }

  @PostMapping("/checklists")
  @Operation(
      summary = "Publicar checklist com grupos e itens",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void checklist(@RequestBody CatalogCommands.Checklist value) {
    commands.publishChecklist(value);
  }

  @PostMapping("/components")
  @Operation(
      summary = "Cadastrar componente",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void component(@RequestBody CatalogCommands.NamedEntity value) {
    commands.createComponent(value);
  }

  @PostMapping("/defect-types")
  @Operation(
      summary = "Cadastrar tipo de defeito",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void defect(@RequestBody CatalogCommands.NamedEntity value) {
    commands.createDefectType(value);
  }
}
