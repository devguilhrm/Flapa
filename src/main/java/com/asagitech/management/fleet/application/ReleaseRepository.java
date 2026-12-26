package com.asagitech.management.fleet.application;
import com.asagitech.management.fleet.domain.OperationalDecision;
import java.util.*;
public interface ReleaseRepository {
  record Saved(OperationalDecision decision,UUID orderId,String actorName,boolean validBasis,boolean deactivatedAfter) {}
  Optional<Saved> find(UUID id);
  Optional<Saved> latest(UUID equipmentId);
  void insert(OperationalDecision decision);
  List<Saved> history(UUID equipmentId,UUID actorId,int limit,int offset);
  long count(UUID equipmentId,UUID actorId);
}
