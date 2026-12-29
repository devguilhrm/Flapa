package com.asagitech.management.nonconformities.application;

import java.util.*;

public interface ClassificationCatalog {
  record NamedEntity(UUID id, String name) {}

  void createComponent(NamedEntity component);

  void createDefectType(NamedEntity defectType);
}
