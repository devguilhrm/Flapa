package com.asagitech.management.serviceorders.application;
import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.fleet.api.EquipmentReleaseDecisions;
import com.asagitech.management.platform.api.*;
import java.util.UUID;
/** Valida o fundamento no proprietário da revisão e coordena a escrita da decisão em Frota. */
public class ReleaseDecisionService {
  private final RevisionRepository repository;private final RevisionService revisions;
  private final OrderService orders;private final EquipmentReleaseDecisions decisions;
  private final AccessPolicy access;private final TransactionRunner transactions;
  public ReleaseDecisionService(RevisionRepository repository,RevisionService revisions,OrderService orders,
      EquipmentReleaseDecisions decisions,AccessPolicy access,TransactionRunner transactions) {
    this.repository=repository;this.revisions=revisions;this.orders=orders;this.decisions=decisions;this.access=access;this.transactions=transactions;
  }
  public EquipmentReleaseDecisions.Decision decide(String subject,UUID revisionId,UUID id,long expectedEquipmentVersion,boolean released,String reason) {
    return transactions.execute(() -> {
      access.requireManager(access.actor(subject)); repository.lock(revisionId);
      var revision=revisions.get(subject,revisionId);var order=orders.get(subject,revision.orderId());
      boolean valid=revision.status().equals("SEALED") && order.context()!=null
          && revisionId.equals(order.context().revisionId())
          && order.status()!=com.asagitech.management.serviceorders.domain.ServiceOrder.Status.CANCELLED;
      // O proprietário de Frota recupera recibos anteriores antes de validar uma nova decisão.
      return decisions.decide(subject,order.equipmentId(),revisionId,order.id(),id,expectedEquipmentVersion,released,reason,valid);
    });
  }
}
