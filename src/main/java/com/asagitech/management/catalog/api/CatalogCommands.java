package com.asagitech.management.catalog.api;

import java.util.List;
import java.util.UUID;

public interface CatalogCommands {
  record NamedEntity(UUID id, String name) {}

  record WorkFront(UUID id, String code, String name) {}

  record User(UUID id, String subject, String name) {}

  record Equipment(UUID id, UUID modelId, UUID workFrontId, String fleetNumber) {}

  record Model(UUID id, UUID manufacturerId, UUID categoryId, String name) {}

  record ChecklistItem(
      UUID id,
      String code,
      String description,
      boolean required,
      boolean allowsNotApplicable,
      boolean observationRequired,
      boolean evidenceRequired) {}

  record ChecklistGroup(UUID id, String title, List<ChecklistItem> items) {}

  record Checklist(
      UUID modelId, UUID versionId, UUID categoryId, String name, List<ChecklistGroup> groups) {}

  void createUser(User user);

  void createWorkFront(WorkFront front);

  void grantWorkFront(UUID userId, UUID frontId);

  void createManufacturer(NamedEntity manufacturer);

  void createCategory(NamedEntity category);

  void createModel(Model model);

  void createEquipment(Equipment equipment);

  void publishChecklist(Checklist checklist);

  void createComponent(NamedEntity component);

  void createDefectType(NamedEntity defectType);
}
