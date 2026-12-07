package com.asagitech.management.notifications.application;

import java.util.*;

public interface NotificationQueries {
  List<Map<String, Object>> list(String subject, int limit, int offset);

  void markRead(String subject, UUID id);
}
