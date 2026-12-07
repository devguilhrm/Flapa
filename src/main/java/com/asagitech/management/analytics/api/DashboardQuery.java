package com.asagitech.management.analytics.api;

import java.time.Instant;
import java.util.*;

public interface DashboardQuery {
  Map<String, Object> calculate(String subject, UUID workFrontId, Instant from, Instant to);
}
