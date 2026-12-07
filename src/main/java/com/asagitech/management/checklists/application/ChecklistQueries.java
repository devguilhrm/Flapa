package com.asagitech.management.checklists.application;

import java.util.*;

public interface ChecklistQueries {

  List<Map<String, Object>> checklists(String subject, UUID equipment);

  Map<String, Object> checklist(String subject, UUID equipment, UUID version);
}
