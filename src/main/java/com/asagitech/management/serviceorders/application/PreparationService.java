package com.asagitech.management.serviceorders.application;

import com.asagitech.management.fleet.api.MeterConfiguration.Mode;
import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.fleet.api.EquipmentAccess;
import com.asagitech.management.platform.api.*;
import com.asagitech.management.serviceorders.domain.InspectionPreparation;
import java.util.*;

public class PreparationService {
  private final PreparationRepository preparations;
  private final RevisionRepository repository;
  private final RevisionService revisions;
  private final OrderService orders;
  private final AccessPolicy access;
  private final EquipmentAccess fleet;
  private final TransactionRunner transactions;

  public PreparationService(
      PreparationRepository preparations,
      RevisionRepository repository,
      RevisionService revisions,
      OrderService orders,
      AccessPolicy access,
      EquipmentAccess fleet,
      TransactionRunner transactions) {
    this.preparations = preparations;
    this.repository = repository;
    this.revisions = revisions;
    this.orders = orders;
    this.access = access;
    this.fleet = fleet;
    this.transactions = transactions;
  }

  public record Receipt(UUID revisionId, UUID preparationId, long version) {}

  public List<PreparationRepository.Reading> latestReadings(String subject, UUID equipmentId) {
    UUID actor = access.actor(subject);
    var equipment = fleet.current(equipmentId);
    access.requireWorkFront(actor, equipment.workFrontId());
    return preparations.latestReadings(equipmentId, actor, access.manages(actor));
  }

  public Receipt record(
      String subject, UUID revisionId, UUID id, long baseVersion, InspectionPreparation details,
      String correctionReason) {
    final String reason = correctionReason == null || correctionReason.isBlank() ? null : correctionReason.strip();
    if (reason != null && reason.length() > 4000) throw new IllegalArgumentException("Motivo admite até 4000 caracteres.");
    Objects.requireNonNull(id);
    Objects.requireNonNull(details);
    return transactions.execute(() -> {
      var initial = revisions.get(subject, revisionId);
      var order = orders.get(subject, initial.orderId());
      // Serializa leituras entre OSs distintas antes de adquirir os locks da revisão.
      fleet.lock(order.equipmentId());
      UUID actor = access.actor(subject);
      var previous = preparations.find(id);
      if (previous.isPresent()) {
        var old = previous.get();
        if (!old.revisionId().equals(revisionId)
            || !old.actorId().equals(actor)
            || old.baseVersion() != baseVersion
            || !old.details().equals(details)
            || !Objects.equals(old.correctionReason(), reason))
          throw new BusinessException(
              BusinessException.Kind.CONFLICT,
              "IDEMPOTENCY_CONFLICT",
              "Identidade já utilizada por outro comando.");
        return new Receipt(revisionId, id, baseVersion + 1);
      }
      // Um recibo confirmado permanece recuperável após cancelamento; só novos
      // comandos precisam adquirir o lock que exige uma OS ainda editável.
      repository.lock(revisionId);
      var revision = revisions.get(subject, revisionId);
      revision.toDomain().requireEditable(baseVersion);
      var configuration = repository.meterConfiguration(revisionId);
      if ((configuration.hourMeter() == Mode.NOT_APPLICABLE && details.hourMeter() != null)
          || (configuration.odometer() == Mode.NOT_APPLICABLE && details.odometer() != null))
        throw new BusinessException(BusinessException.Kind.INVALID, "METER_NOT_APPLICABLE",
            "Remova a leitura do medidor não aplicável a esta revisão.");
      var source = preparations.sourceRevision(revisionId);
      if (source.isPresent()) {
        var original = preparations.current(source.get()).map(PreparationRepository.Entry::details)
            .orElseGet(() -> new InspectionPreparation("", "", "", null, null, null));
        if (!Objects.equals(original.hourMeter(), details.hourMeter())
            || !Objects.equals(original.odometer(), details.odometer())
            || !Objects.equals(original.observedAt(), details.observedAt())) {
          access.requireManager(actor);
          if (reason == null) throw new IllegalArgumentException("Informe o motivo da correção de leitura selada.");
        }
      }
      preparations
          .readingSequence(order.equipmentId(), order.id(), revisionId)
          .forEach(details::requireChronological);
      preparations.append(id, revisionId, actor, baseVersion, details, reason);
      return new Receipt(revisionId, id, baseVersion + 1);
    });
  }
}
