package com.asagitech.management.checklists.application;

import java.time.Instant;
import java.util.UUID;

public record ChecklistDraft(UUID id, long version, ChecklistPublication.Checklist definition, Instant updatedAt) {}
