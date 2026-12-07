package com.asagitech.management.catalog.api;

import java.util.*;

public interface CatalogQueries {
  List<Map<String, Object>> classifications(String subject, String kind);

  List<Map<String, Object>> users(String subject, UUID front);

  List<Map<String, Object>> workFronts(String subject);

  List<Map<String, Object>> equipment(String subject, UUID front, int limit, int offset);

  List<Map<String, Object>> checklists(String subject, UUID equipment);

  Map<String, Object> checklist(String subject, UUID equipment, UUID version);
}
