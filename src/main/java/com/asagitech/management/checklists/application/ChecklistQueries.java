package com.asagitech.management.checklists.application;

import java.util.*;

public interface ChecklistQueries {
  record CatalogPage(List<Map<String, Object>> items, long total, int limit, int offset) {}

  CatalogPage catalog(String subject, UUID categoryId, String query, int limit, int offset);

  Map<String, Object> version(String subject, UUID id);

  List<Map<String, Object>> checklists(String subject, UUID equipment);

  Map<String, Object> checklist(String subject, UUID equipment, UUID version);
}
