package com.asagitech.management.notifications.application;

import java.util.List;
import java.util.UUID;

public record NotificationEvent(
    UUID eventId,
    UUID orderId,
    UUID actorId,
    long version,
    String type,
    UUID scheduleId,
    List<UUID> recipientIds,
    String reason) {}
