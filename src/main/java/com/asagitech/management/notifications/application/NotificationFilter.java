package com.asagitech.management.notifications.application;

import java.time.Instant;
import java.util.*;

public record NotificationFilter(UUID workFrontId, Boolean unread, String type, String severity, Instant from, Instant to, int limit, int offset) {
  public NotificationFilter {
    if(limit<1||limit>100||offset<0||(type!=null&&type.length()>100)
        || (severity!=null&&!Set.of("INFO","LOW","MEDIUM","HIGH","CRITICAL").contains(severity))
        || (from!=null&&to!=null&&!from.isBefore(to)))throw new IllegalArgumentException("Verifique filtros, período e paginação dos avisos.");
  }
}
