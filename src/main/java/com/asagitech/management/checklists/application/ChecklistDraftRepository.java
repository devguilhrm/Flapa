package com.asagitech.management.checklists.application;

import java.time.Instant;
import java.util.*;

public interface ChecklistDraftRepository {
  void lock(UUID id, UUID author);
  Optional<ChecklistDraft> version(UUID id, long version);
  Optional<ChecklistDraft> current(UUID id, UUID author);
  List<ChecklistDraft> list(UUID author, int limit, int offset);
  boolean published(UUID version);
  void append(ChecklistDraft draft);
}
