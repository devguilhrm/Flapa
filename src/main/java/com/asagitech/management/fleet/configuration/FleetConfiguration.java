package com.asagitech.management.fleet.configuration;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.fleet.application.*;
import com.asagitech.management.platform.api.TransactionRunner;
import java.time.Clock;
import org.springframework.context.annotation.*;

@Configuration
@Profile("!base")
public class FleetConfiguration {
  @Bean
  com.asagitech.management.fleet.api.EquipmentReleaseDecisions equipmentReleaseDecisions(EquipmentRepository equipment,
      ReleaseRepository decisions,com.asagitech.management.nonconformities.api.EquipmentImpediments impediments,
      AccessPolicy access,TransactionRunner transactions,com.asagitech.management.platform.api.EventOutbox outbox,Clock clock) {
    return new EquipmentReleaseService(equipment,decisions,impediments,access,transactions,outbox,clock);
  }

  @Bean
  ModelMeterPolicyService modelMeterPolicyService(ModelMeterPolicyRepository repository,
      AccessPolicy access, TransactionRunner transactions) {
    return new ModelMeterPolicyService(repository, access, transactions);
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
