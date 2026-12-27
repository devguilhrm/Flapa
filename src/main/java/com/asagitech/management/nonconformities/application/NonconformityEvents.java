package com.asagitech.management.nonconformities.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.EventOutbox;
import java.util.*;

/** Congela a audiência do fato na mesma transação de NC/histórico. */
public class NonconformityEvents {
  public record Context(UUID id,long version,UUID frontId,UUID orderId,UUID revisionId,UUID responsibleId,String severity) {}
  private final AccessPolicy access;
  private final EventOutbox outbox;
  public NonconformityEvents(AccessPolicy access,EventOutbox outbox) {this.access=access;this.outbox=outbox;}
  public void append(Context context,UUID actor,String action,String reason) {
    var recipients=new LinkedHashSet<UUID>();
    if(Set.of("OPENED","SUBMITTED","REINSPECTION_LINKED").contains(action))recipients.addAll(access.managersOf(context.frontId()));
    if(Set.of("ASSIGNED","APPROVED","REJECTED").contains(action)&&context.responsibleId()!=null)recipients.add(context.responsibleId());
    outbox.append(context.id(),context.version(),actor,"NONCONFORMITY_"+action,Map.of(
      "orderId",context.orderId(),"revisionId",context.revisionId(),"workFrontId",context.frontId(),
      "nonconformityId",context.id(),"severity",context.severity(),"recipientIds",recipients,"reason",reason));
  }
}
