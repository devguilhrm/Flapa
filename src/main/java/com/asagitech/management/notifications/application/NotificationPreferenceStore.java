package com.asagitech.management.notifications.application;
import java.util.UUID;

public interface NotificationPreferenceStore {
  NotificationSettings read(UUID actor);
  boolean save(UUID actor,long expectedVersion,NotificationSettings settings);
}
