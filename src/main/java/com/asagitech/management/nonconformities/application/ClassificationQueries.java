package com.asagitech.management.nonconformities.application;

import java.util.*;

public interface ClassificationQueries {

  List<Map<String, Object>> classifications(String subject, String kind);
}
