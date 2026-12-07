package com.asagitech.management.catalog.configuration;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.catalog.application.*;
import com.asagitech.management.platform.api.TransactionRunner;
import java.time.Clock;
import org.springframework.context.annotation.*;

@Configuration
@Profile("!base")
public class CatalogConfiguration {
  @Bean
  ChecklistService checklistService(
      ChecklistRepository repository, TransactionRunner transactions, AccessPolicy access) {
    return new ChecklistService(repository, transactions, access);
  }

  @Bean
  EquipmentService equipmentService(
      EquipmentRepository repository,
      AccessPolicy access,
      TransactionRunner transactions,
      Clock clock) {
    return new EquipmentService(repository, access, transactions, clock);
  }
}
