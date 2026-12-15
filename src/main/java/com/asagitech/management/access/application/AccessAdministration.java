package com.asagitech.management.access.application;

import java.util.*;

public interface AccessAdministration {
  record User(UUID id, String subject, String name, String role, UUID workFrontId) {}

  record WorkFront(UUID id, String code, String name) {}

  void createUser(User user);

  boolean createWorkFront(WorkFront front);

  void grantWorkFront(UUID userId, UUID frontId);
}
