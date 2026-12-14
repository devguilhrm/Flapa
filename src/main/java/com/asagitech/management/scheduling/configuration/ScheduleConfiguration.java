package com.asagitech.management.scheduling.configuration;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.TransactionRunner;
import com.asagitech.management.scheduling.application.*;
import org.springframework.context.annotation.*;

@Configuration
@Profile("!base")
public class ScheduleConfiguration {

  @Bean
  ScheduleService schedule(
      ScheduleRepository repository,
      AccessPolicy access,
      TransactionRunner transactions,
      com.asagitech.management.serviceorders.api.OrderScheduling orders,
      com.asagitech.management.documents.api.RevisionReports reports,
      com.asagitech.management.fleet.api.EquipmentAccess fleet,
      com.asagitech.management.checklists.api.ChecklistDefinition checklists,
      com.asagitech.management.nonconformities.api.TreatmentCommands nonconformities,
      com.asagitech.management.platform.api.EventOutbox outbox,
      com.asagitech.management.serviceorders.api.ScheduledOrders scheduledOrders) {
    return new ScheduleService(
        repository,
        access,
        transactions,
        orders,
        reports,
        fleet,
        checklists,
        nonconformities,
        new ScheduleChanges(repository, access, outbox),
        scheduledOrders);
  }
}
