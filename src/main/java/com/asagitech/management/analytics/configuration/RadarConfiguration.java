package com.asagitech.management.analytics.configuration;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.analytics.application.*;
import com.asagitech.management.fleet.api.EquipmentAccess;
import com.asagitech.management.platform.api.TransactionRunner;
import java.time.Clock;
import org.springframework.context.annotation.*;

@Configuration
@Profile("!base")
public class RadarConfiguration {
  @Bean
  RadarService radarService(
      RadarStore store,
      AccessPolicy access,
      EquipmentAccess fleet,
      TransactionRunner tx,
      Clock clock) {
    return new RadarService(store, access, fleet, tx, clock);
  }
}
