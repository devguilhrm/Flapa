package com.asagitech.management.catalog.application;

import com.asagitech.management.catalog.api.CatalogCommands.Checklist;
import com.asagitech.management.catalog.domain.ChecklistVersion;

/** Grava a versão integral já validada, dentro da transação de publicação. */
public interface ChecklistRepository {
  void store(Checklist checklist, ChecklistVersion version);
}
