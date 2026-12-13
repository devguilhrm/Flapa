package com.asagitech.management.serviceorders.configuration;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.TransactionRunner;
import com.asagitech.management.serviceorders.application.*;
import java.time.Clock;
import org.springframework.context.annotation.*;

@Configuration
@Profile("!base")
public class OrderConfiguration {
  @Bean
  OrderService orderService(
      OrderRepository repository,
      AccessPolicy access,
      TransactionRunner transactions,
      Clock clock) {
    return new OrderService(repository, access, transactions, clock);
  }

  @Bean
  RevisionService revisionService(
      RevisionRepository repository,
      OrderService orders,
      AccessPolicy access,
      TransactionRunner transactions) {
    return new RevisionService(repository, orders, access, transactions);
  }

  @Bean
  EvidenceService evidenceService(
      RevisionRepository repository,
      RevisionService revisions,
      TransactionRunner transactions,
      AccessPolicy access) {
    return new EvidenceService(repository, revisions, transactions, access);
  }

  @Bean
  CompletionService completionService(
      RevisionRepository repository,
      RevisionService revisions,
      CompletionRepository completion,
      AccessPolicy access,
      TransactionRunner transactions) {
    return new CompletionService(repository, revisions, completion, access, transactions);
  }
}
