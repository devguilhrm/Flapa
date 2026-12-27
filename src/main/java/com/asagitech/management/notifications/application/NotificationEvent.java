package com.asagitech.management.notifications.application;

import java.time.Instant;
import java.util.*;

public record NotificationEvent(UUID eventId,UUID orderId,UUID actorId,long version,String type,
    UUID scheduleId,List<UUID> recipientIds,String reason,Integer schemaVersion,UUID aggregateId,
    UUID workFrontId,UUID nonconformityId,UUID revisionId,String severity,Instant occurredAt) {
  public NotificationEvent {
    if(recipientIds!=null)recipientIds=List.copyOf(new TreeSet<>(recipientIds));
  }
  public NotificationEvent(UUID eventId,UUID orderId,UUID actorId,long version,String type,
      UUID scheduleId,List<UUID> recipientIds,String reason) {
    this(eventId,orderId,actorId,version,type,scheduleId,recipientIds,reason,null,null,null,null,null,null,null);
  }
}
