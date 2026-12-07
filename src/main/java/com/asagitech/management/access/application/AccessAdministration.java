package com.asagitech.management.access.application;

import java.util.*;

public interface AccessAdministration {
  record User(UUID id, String subject, String name) {}

  record WorkFront(UUID id, String code, String name) {}

  void createUser(User user);

  void createWorkFront(WorkFront front);

  void grantWorkFront(UUID userId, UUID frontId);
}
