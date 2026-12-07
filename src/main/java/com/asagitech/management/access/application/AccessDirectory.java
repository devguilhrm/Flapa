package com.asagitech.management.access.application;

import java.util.*;

public interface AccessDirectory {

  List<Map<String, Object>> users(String subject, UUID front);

  List<Map<String, Object>> workFronts(String subject);
}
