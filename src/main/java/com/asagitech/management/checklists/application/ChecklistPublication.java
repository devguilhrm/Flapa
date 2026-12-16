package com.asagitech.management.checklists.application;

import java.util.*;

public interface ChecklistPublication {
  record ChecklistItem(
      UUID id,
      String code,
      String description,
      boolean required,
      boolean allowsNotApplicable,
      boolean observationRequired,
      boolean evidenceRequired,
      String instruction) {}

  record ChecklistGroup(UUID id, String title, List<ChecklistItem> items) {}

  record Checklist(
      UUID modelId, UUID versionId, UUID categoryId, String name, List<ChecklistGroup> groups) {}
}
