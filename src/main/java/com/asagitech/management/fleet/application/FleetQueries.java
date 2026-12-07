package com.asagitech.management.fleet.application;

import java.util.*;

public interface FleetQueries {

  List<Map<String, Object>> equipment(String subject, UUID front, int limit, int offset);
}
