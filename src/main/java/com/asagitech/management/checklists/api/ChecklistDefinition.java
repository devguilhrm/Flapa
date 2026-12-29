package com.asagitech.management.checklists.api;

import java.util.*;

/** Contrato de elegibilidade e regras preservadas de uma versão. */
public interface ChecklistDefinition {
  record Item(
      UUID id,
      boolean required,
      boolean allowsNotApplicable,
      boolean observationRequired,
      boolean evidenceRequired) {}

  boolean eligible(UUID versionId, UUID equipmentCategoryId);

  List<Item> items(UUID versionId);
}
