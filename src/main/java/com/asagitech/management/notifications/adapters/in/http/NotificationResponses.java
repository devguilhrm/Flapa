package com.asagitech.management.notifications.adapters.in.http;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.*;

public final class NotificationResponses {
  private NotificationResponses() {}

  @Schema(name = "NotificationsNotification")
  public record Notification(
      UUID id,
      @Schema(
              types = {"string", "null"},
              format = "uuid")
          UUID orderId,
      @Schema(
              types = {"string", "null"},
              format = "uuid")
          UUID scheduleId,
      @Schema(types = {"string", "null"}) String reason,
      String type,
      Instant createdAt,
      @Schema(
              types = {"string", "null"},
              format = "date-time")
          Instant readAt,
      UUID workFrontId, UUID nonconformityId, UUID revisionId, String severity,
      UUID aggregateId, Long aggregateVersion, Instant occurredAt) {}
}
