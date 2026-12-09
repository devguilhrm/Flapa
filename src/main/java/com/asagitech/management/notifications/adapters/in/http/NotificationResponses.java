package com.asagitech.management.notifications.adapters.in.http;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.*;

public final class NotificationResponses {
  private NotificationResponses() {}

  @Schema(name = "NotificationsNotification")
  public record Notification(
      UUID id,
      UUID orderId,
      String type,
      Instant createdAt,
      @Schema(
              types = {"string", "null"},
              format = "date-time")
          Instant readAt) {}
}
