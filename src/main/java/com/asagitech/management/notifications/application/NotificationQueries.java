package com.asagitech.management.notifications.application;

import java.util.*;

public interface NotificationQueries {
  default List<Map<String, Object>> list(String subject,int limit,int offset) {
    return search(subject,new NotificationFilter(null,null,null,null,null,null,limit,offset)).items();
  }
  NotificationPage search(String subject,NotificationFilter filter);
  InspectionSummary summary(String subject,UUID front);

  void markRead(String subject, UUID id);
}
