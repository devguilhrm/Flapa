package com.asagitech.management.catalog.adapters.in.http;

import com.asagitech.management.catalog.api.CatalogCommands;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class CatalogController {
  private final CatalogCommands commands;

  public CatalogController(CatalogCommands commands) {
    this.commands = commands;
  }

  @PostMapping("/users")
  public void user(@RequestBody CatalogCommands.User user) {
    commands.createUser(user);
  }

  @PostMapping("/work-fronts")
  public void front(@RequestBody CatalogCommands.WorkFront front) {
    commands.createWorkFront(front);
  }

  @PostMapping("/users/{userId}/work-fronts/{frontId}")
  public void grant(@PathVariable UUID userId, @PathVariable UUID frontId) {
    commands.grantWorkFront(userId, frontId);
  }

  @PostMapping("/manufacturers")
  public void manufacturer(@RequestBody CatalogCommands.NamedEntity value) {
    commands.createManufacturer(value);
  }

  @PostMapping("/categories")
  public void category(@RequestBody CatalogCommands.NamedEntity value) {
    commands.createCategory(value);
  }

  @PostMapping("/models")
  public void model(@RequestBody CatalogCommands.Model value) {
    commands.createModel(value);
  }

  @PostMapping("/equipment")
  public void equipment(@RequestBody CatalogCommands.Equipment value) {
    commands.createEquipment(value);
  }

  @PostMapping("/checklists")
  public void checklist(@RequestBody CatalogCommands.Checklist value) {
    commands.publishChecklist(value);
  }

  @PostMapping("/components")
  public void component(@RequestBody CatalogCommands.NamedEntity value) {
    commands.createComponent(value);
  }

  @PostMapping("/defect-types")
  public void defect(@RequestBody CatalogCommands.NamedEntity value) {
    commands.createDefectType(value);
  }
}
