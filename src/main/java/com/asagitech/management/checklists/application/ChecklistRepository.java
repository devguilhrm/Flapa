package com.asagitech.management.checklists.application;

import com.asagitech.management.checklists.application.ChecklistPublication.Checklist;
import com.asagitech.management.checklists.domain.ChecklistVersion;

/** Grava a versão integral já validada, dentro da transação de publicação. */
public interface ChecklistRepository {
  void store(Checklist checklist, ChecklistVersion version, java.util.UUID author, java.time.Instant instant);
}
