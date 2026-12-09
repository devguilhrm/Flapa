package com.asagitech.management.analytics.application;

import com.asagitech.management.analytics.domain.RadarMetrics.*;
import java.util.*;

public interface RadarStore {
  Optional<Entry> find(UUID id);

  Entry insert(Sample sample, UUID front, UUID actor);

  List<Entry> list(UUID front, UUID equipment, String from, String to);
}
