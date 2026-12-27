package com.asagitech.management.scheduling.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.EventOutbox;
import com.asagitech.management.scheduling.application.ScheduleRepository.Reservation;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.UUID;

/** Histórico e destinatários correspondem à mesma versão, na transação do comando. */
public class ScheduleChanges {
  private final ScheduleRepository repository;
  private final AccessPolicy access;
  private final EventOutbox outbox;

  public ScheduleChanges(ScheduleRepository repository, AccessPolicy access, EventOutbox outbox) {
    this.repository = repository;
    this.access = access;
    this.outbox = outbox;
  }

  Reservation record(UUID id, UUID actor, long version, String action, String reason) {
    Reservation row = repository.find(id, false).orElseThrow();
    repository.recordChange(id, actor, version, action, reason);
    var recipients = new LinkedHashSet<UUID>();
    if (action.equals("CANCELLATION_REQUESTED")) {
      recipients.addAll(access.managersOf(row.workFrontId()));
    } else {
      recipients.add(row.responsibleId());
      if (row.cancellationRequest() != null
          && (action.equals("CANCELLATION_APPROVED")
              || action.equals("CANCELLATION_REJECTED")
              || action.equals("CANCELLED")
                  && row.cancellationRequest().state().equals("APPROVED")))
        recipients.add(row.cancellationRequest().requestedBy());
    }
    outbox.append(
        id,
        version,
        actor,
        "SCHEDULE_" + action,
        Map.of("scheduleId", id, "workFrontId", row.workFrontId(), "reason", reason, "recipientIds", recipients));
    return row;
  }
}
