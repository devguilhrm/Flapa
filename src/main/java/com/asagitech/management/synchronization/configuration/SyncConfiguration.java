package com.asagitech.management.synchronization.configuration;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.TransactionRunner;
import com.asagitech.management.serviceorders.api.OrderOperationExecutor;
import com.asagitech.management.synchronization.application.*;
import org.springframework.context.annotation.*;

/** Conecta o caso de uso puro às portas de persistência e serialização. */
@Configuration
@Profile("!base")
public class SyncConfiguration {
  @Bean
  SyncService syncService(
      SyncStore store,
      AccessPolicy access,
      OrderOperationExecutor orders,
      TransactionRunner transactions,
      OperationCodec codec, com.asagitech.management.platform.api.EventOutbox outbox) {
    return new SyncService(store, access, orders, transactions, codec, outbox);
  }
}
