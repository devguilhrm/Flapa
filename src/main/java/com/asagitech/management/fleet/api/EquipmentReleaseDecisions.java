package com.asagitech.management.fleet.api;
import java.time.Instant;
import java.util.*;
public interface EquipmentReleaseDecisions {
  record Decision(UUID id, UUID equipmentId, UUID revisionId, UUID orderId, UUID actorId,
      String actorName, UUID workFrontId, long equipmentVersion, boolean released,
      String reason, Instant decidedAt, UUID supersedesId) {}
  record History(List<Decision> items,long total,int limit,int offset,boolean hasNext) {}
  record Status(UUID equipmentId,long equipmentVersion,String state,String reason,
      Decision latestDecision,boolean restrictedHistory,Instant evaluatedAt,History history) {}
  Decision decide(String subject,UUID equipmentId,UUID revisionId,UUID orderId,UUID id,
      long expectedEquipmentVersion,boolean released,String reason,boolean validBasis);
  Status status(String subject,UUID equipmentId,int limit,int offset);
}
