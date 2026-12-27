package com.asagitech.management.notifications.application;

import java.time.Instant;

public record NotificationSettings(long version, boolean systemNotices, boolean inspectionSummary, Instant updatedAt) {
  public static NotificationSettings defaults() { return new NotificationSettings(0,true,false,null); }
}
