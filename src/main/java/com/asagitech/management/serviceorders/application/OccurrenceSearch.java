package com.asagitech.management.serviceorders.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.BusinessException;
import java.util.Set;
import java.util.UUID;

public class OccurrenceSearch {
  private final AccessPolicy access;
  private final OccurrenceRepository repository;

  public OccurrenceSearch(AccessPolicy access, OccurrenceRepository repository) {
    this.access = access;
    this.repository = repository;
  }

  public OccurrenceRepository.Page search(
      String subject, UUID front, OccurrenceRepository.Filter filter) {
    UUID actor = access.actor(subject);
    access.requireWorkFront(actor, front);
    if (filter.limit() < 1
        || filter.limit() > 100
        || filter.offset() < 0
        || (filter.query() != null && filter.query().length() > 255)
        || (filter.from() != null && filter.to() != null && !filter.from().isBefore(filter.to()))
        || (filter.status() != null
            && !Set.of(
                    "OPEN",
                    "ASSIGNED",
                    "IN_PROGRESS",
                    "AWAITING_REVIEW",
                    "COMPLETED",
                    "CANCELLED",
                    "UNCLASSIFIED")
                .contains(filter.status()))
        || (filter.severity() != null
            && !Set.of("LOW", "MEDIUM", "HIGH", "CRITICAL").contains(filter.severity())))
      throw new BusinessException(
          BusinessException.Kind.INVALID,
          "INVALID_QUERY",
          "Verifique os filtros e o período das ocorrências.");
    return repository.search(front, access.manages(actor) ? null : actor, filter);
  }
}
