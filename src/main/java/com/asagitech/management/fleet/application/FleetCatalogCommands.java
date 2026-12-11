package com.asagitech.management.fleet.application;

import java.util.*;

public interface FleetCatalogCommands {
  record NamedEntity(UUID id, String name) {}

  record Model(UUID id, UUID manufacturerId, UUID categoryId, String name) {}

  record Equipment(UUID id, UUID modelId, UUID workFrontId, String fleetNumber,
      com.asagitech.management.fleet.domain.EquipmentIdentification identification) {}

  void createManufacturer(NamedEntity manufacturer);

  void createCategory(NamedEntity category);

  void createModel(Model model);
}
