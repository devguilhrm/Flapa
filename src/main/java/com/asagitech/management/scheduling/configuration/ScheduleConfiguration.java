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
      com.asagitech.management.serviceorders.api.OrderScheduling orders) {
    return new ScheduleService(repository, access, transactions, orders);
  }
}
