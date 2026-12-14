package com.asagitech.management.checklists.configuration;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.checklists.application.*;
import com.asagitech.management.platform.api.TransactionRunner;
import org.springframework.context.annotation.*;

@Configuration
@Profile("!base")
public class ChecklistConfiguration {
  @Bean ChecklistDraftService checklistDraftService(ChecklistDraftRepository drafts, AccessPolicy access,
      TransactionRunner tx, java.time.Clock clock) {
    return new ChecklistDraftService(drafts, access, tx, clock);
  }
  @Bean
  ChecklistService checklistService(
      ChecklistRepository repository, TransactionRunner tx, AccessPolicy access, java.time.Clock clock) {
    return new ChecklistService(repository, tx, access, clock);
  }
}
