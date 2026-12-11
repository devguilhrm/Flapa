package com.asagitech.management.access.application;

import java.util.List;
import java.util.UUID;

/** Diretório declaratório para primeiro acesso ao ambiente MVP. */
public interface OperationalDirectory {
  record Front(UUID id, String code, String name) {}
  record User(UUID id, String name, String role, List<Front> workFronts) {}
  List<User> users();
}
