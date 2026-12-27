package com.asagitech.management.fleet.application;
import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.fleet.api.EquipmentReleaseDecisions;
import com.asagitech.management.fleet.domain.*;
import com.asagitech.management.nonconformities.api.EquipmentImpediments;
import com.asagitech.management.platform.api.*;
import java.time.Clock;
import java.util.*;
public class EquipmentReleaseService implements EquipmentReleaseDecisions {
  private final EquipmentRepository equipment;
  private final ReleaseRepository decisions;
  private final EquipmentImpediments impediments;
  private final AccessPolicy access;
  private final TransactionRunner transactions;
  private final EventOutbox outbox;
  private final Clock clock;
  public EquipmentReleaseService(EquipmentRepository equipment,ReleaseRepository decisions,
      EquipmentImpediments impediments,AccessPolicy access,TransactionRunner transactions,EventOutbox outbox,Clock clock) {
    this.equipment=equipment;this.decisions=decisions;this.impediments=impediments;this.access=access;
    this.transactions=transactions;this.outbox=outbox;this.clock=clock;
  }
  private Equipment authorized(String subject,UUID id,boolean lock) {
    UUID actor=access.actor(subject);
    if (lock) access.requireManager(actor);
    var row=equipment.find(id,lock).orElseThrow(() -> new BusinessException(BusinessException.Kind.NOT_FOUND,"EQUIPMENT_NOT_FOUND","Equipamento não encontrado."));
    access.requireWorkFront(actor,row.workFrontId()); return row;
  }
  private Decision view(ReleaseRepository.Saved saved) {
    var row=saved.decision();
    return new Decision(row.id(),row.equipmentId(),row.revisionId(),saved.orderId(),row.actorId(),saved.actorName(),row.workFrontId(),row.equipmentVersion(),row.released(),row.reason(),row.decidedAt(),row.supersedesId());
  }
  @Override public Decision decide(String subject,UUID equipmentId,UUID revisionId,UUID orderId,UUID id,
      long expectedVersion,boolean released,String reason,boolean validBasis) {
    return transactions.execute(() -> {
      var before=authorized(subject,equipmentId,true); UUID actor=access.actor(subject);
      var previous=decisions.find(id);
      if (previous.isPresent()) {
        var old=previous.get().decision();
        if (!old.equipmentId().equals(equipmentId) || !old.revisionId().equals(revisionId)
            || !old.actorId().equals(actor) || old.equipmentVersion()!=expectedVersion+1
            || old.released()!=released || !old.reason().equals(reason==null?null:reason.strip()))
          throw new BusinessException(BusinessException.Kind.CONFLICT,"IDEMPOTENCY_CONFLICT","Identificador usado por outra decisão.");
        return view(previous.get());
      }
      if(!validBasis) throw new BusinessException(BusinessException.Kind.CONFLICT,"RELEASE_BASIS_REQUIRED",
          "A decisão exige revisão corrente selada de inspeção não cancelada.");
      before.requireActive(); before.requireVersion(expectedVersion);
      var facts=impediments.forEquipment(equipmentId);
      if (released && !facts.active().isEmpty()) throw new BusinessException(BusinessException.Kind.CONFLICT,
          "ACTIVE_HIGH_NONCONFORMITY","NC alta/crítica ativa impede liberar o equipamento.");
      var last=decisions.latest(equipmentId);
      var decision=new OperationalDecision(id,equipmentId,revisionId,actor,before.workFrontId(),
          before.version()+1,released,reason,clock.instant(),last.map(d->d.decision().id()).orElse(null),facts.versions());
      var after=before.recordReleaseDecision();
      equipment.save(before,after,actor,"RELEASE_DECIDED",decision.reason(),decision.decidedAt());
      decisions.insert(decision);
      outbox.append(equipmentId,after.version(),actor,released?"EQUIPMENT_RELEASED":"EQUIPMENT_BLOCKED",Map.of(
          "orderId",orderId,"revisionId",revisionId,"workFrontId",decision.workFrontId(),
          "recipientIds",access.managersOf(decision.workFrontId()),"reason",decision.reason()));
      return view(decisions.find(id).orElseThrow());
    });
  }
  @Override public Status status(String subject,UUID equipmentId,int limit,int offset) {
    var row=authorized(subject,equipmentId,false); UUID actor=access.actor(subject);
    if(limit<1 || limit>100 || offset<0) throw new IllegalArgumentException("Paginação inválida.");
    var facts=impediments.forEquipment(equipmentId); var latest=decisions.latest(equipmentId);
    String state="UNRECORDED", reason="NO_DECISION"; boolean restricted=false; Decision visible=null;
    if (!row.active()) {state="BLOCKED";reason="EQUIPMENT_INACTIVE";}
    else if(!facts.active().isEmpty()) {state="BLOCKED";reason="ACTIVE_HIGH_NONCONFORMITY";}
    if(latest.isPresent()) {
      var saved=latest.get();var decision=saved.decision();
      reason=decision.effectiveReason(row.active(),saved.validBasis(),saved.deactivatedAfter(),facts.versions(),facts.active());
      state=decision.released() && reason.equals("DECISION") ? "RELEASED":"BLOCKED";
      try { access.requireWorkFront(actor,decision.workFrontId()); visible=view(saved); }
      catch(BusinessException error) {if(error.kind()!=BusinessException.Kind.FORBIDDEN) throw error;restricted=true;}
    }
    var items=decisions.history(equipmentId,actor,limit,offset).stream().map(this::view).toList();
    long total=decisions.count(equipmentId,actor);
    return new Status(equipmentId,row.version(),state,reason,visible,restricted,clock.instant(),new History(items,total,limit,offset,(long)offset+items.size()<total));
  }
}
