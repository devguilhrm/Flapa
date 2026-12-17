package com.asagitech.management.serviceorders.application;

import com.asagitech.management.fleet.api.MeterConfiguration.Mode;
import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.*;
import com.asagitech.management.serviceorders.domain.ChecklistCompletion.Condition;
import com.asagitech.management.serviceorders.domain.Revision;
import java.util.*;

public class CompletionService {
  private final RevisionRepository repository;
  private final RevisionService revisions;
  private final CompletionRepository completion;
  private final PreparationRepository preparations;
  private final AccessPolicy access;
  private final TransactionRunner transactions;

  public CompletionService(
      RevisionRepository repository,
      RevisionService revisions,
      CompletionRepository completion,
      PreparationRepository preparations,
      AccessPolicy access,
      TransactionRunner transactions) {
    this.repository = repository;
    this.revisions = revisions;
    this.completion = completion;
    this.preparations = preparations;
    this.access = access;
    this.transactions = transactions;
  }

  public RevisionDetails seal(
      String subject, UUID id, long version, List<CompletionRepository.Finding> findings) {
    return transactions.execute(
        () -> {
          repository.lock(id);
          var revision = revisions.get(subject, id);
          if (revision.status().equals("SEALED")
              && revision.version() == version + 1
              && completion.matchesSeal(id, access.actor(subject), findings)) return revision;
          revision.toDomain().requireEditable(version);
          var configuration = repository.meterConfiguration(id);
          var preparation = preparations.current(id).map(PreparationRepository.Entry::details);
          if ((configuration.hourMeter() == Mode.REQUIRED
                  && preparation.map(details -> details.hourMeter()).isEmpty())
              || (configuration.odometer() == Mode.REQUIRED
                  && preparation.map(details -> details.odometer()).isEmpty()))
            throw new BusinessException(BusinessException.Kind.INVALID, "METER_REQUIRED",
                "Registre os medidores obrigatórios antes da selagem.");
          var nonconforming = new HashSet<UUID>();
          revision.responses().stream()
              .filter(r -> r.condition() == Condition.NONCONFORMING)
              .forEach(r -> nonconforming.add(r.itemId()));
          revision
              .toDomain()
              .requireSealable(
                  version,
                  revisions.pending(subject, id),
                  nonconforming,
                  findings.stream()
                      .map(
                          f ->
                              f == null
                                  ? null
                                  : new Revision.Finding(
                                      f.id(),
                                      f.itemId(),
                                      f.componentId(),
                                      f.defectTypeId(),
                                      f.severity(),
                                      f.description()))
                      .toList());
          completion.seal(id, access.actor(subject), findings);
          return revisions.get(subject, id);
        });
  }

  public RevisionDetails confirm(String subject, UUID id, String hash, String intention) {
    return transactions.execute(
        () -> {
          var revision = revisions.get(subject, id);
          revision.toDomain().confirm(hash, intention);
          completion.confirm(id, access.actor(subject), hash, intention.strip());
          return revision;
        });
  }
}
