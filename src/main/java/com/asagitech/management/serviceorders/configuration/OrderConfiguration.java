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
  OccurrenceSearch occurrenceSearch(AccessPolicy access, OccurrenceRepository repository) {
    return new OccurrenceSearch(access, repository);
  }

  @Bean
  ReleaseDecisionService releaseDecisionService(
      RevisionRepository repository,
      RevisionService revisions,
      OrderService orders,
      com.asagitech.management.fleet.api.EquipmentReleaseDecisions decisions,
      AccessPolicy access,
      TransactionRunner transactions) {
    return new ReleaseDecisionService(
        repository, revisions, orders, decisions, access, transactions);
  }

  @Bean
  InspectionStartService inspectionStartService(
      OrderService orders,
      RevisionService revisions,
      AccessPolicy access,
      TransactionRunner transactions) {
    return new InspectionStartService(orders, revisions, access, transactions);
  }

  @Bean
  OrderService orderService(
      OrderRepository repository,
      AccessPolicy access,
      TransactionRunner transactions,
      Clock clock,com.asagitech.management.platform.api.EventOutbox outbox,com.asagitech.management.nonconformities.api.InspectionOutcome outcomes) {
    return new OrderService(repository, access, transactions, clock,outbox,outcomes);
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
  PreparationService preparationService(
      PreparationRepository preparations,
      RevisionRepository repository,
      RevisionService revisions,
      OrderService orders,
      AccessPolicy access,
      com.asagitech.management.fleet.api.EquipmentAccess fleet,
      TransactionRunner transactions) {
    return new PreparationService(
        preparations, repository, revisions, orders, access, fleet, transactions);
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
      PreparationRepository preparations,
      AccessPolicy access,
      TransactionRunner transactions) {
    return new CompletionService(
        repository, revisions, completion, preparations, access, transactions);
  }
}
