package com.asagitech.management.nonconformities.configuration;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.nonconformities.api.TreatmentCommands;
import com.asagitech.management.nonconformities.application.*;
import com.asagitech.management.platform.api.TransactionRunner;
import java.time.Clock;
import org.springframework.context.annotation.*;

@Configuration
@Profile("!base")
public class TreatmentConfiguration {
  @Bean
  NonconformityEvents nonconformityEvents(AccessPolicy access,com.asagitech.management.platform.api.EventOutbox outbox) {return new NonconformityEvents(access,outbox);}

  @Bean
  TreatmentCommands treatments(
      TreatmentRepository repository,
      AccessPolicy access,
      TransactionRunner transactions,
      Clock clock) {
    return new TreatmentService(repository, access, transactions, clock);
  }
}
