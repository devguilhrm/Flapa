package com.asagitech.management.notifications.application;

public interface NotificationInbox {
  void receive(NotificationEvent event);
}
