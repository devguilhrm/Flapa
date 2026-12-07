package com.asagitech.management.access.adapters.out.persistence;

import com.asagitech.management.access.application.AccessAdministration;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcAccessAdministration implements AccessAdministration {
  private final JdbcClient jdbc;

  public JdbcAccessAdministration(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  private String name(String value) {
    if (value == null || value.isBlank() || value.length() > 120)
      throw new IllegalArgumentException("Informe um nome de até 120 caracteres.");
    return value.strip();
  }

  public void createUser(User user) {
    jdbc.sql("insert into usuario values(?,?,?,true)")
        .params(user.id(), name(user.subject()), name(user.name()))
        .update();
  }

  public void createWorkFront(WorkFront front) {
    jdbc.sql("insert into frente_trabalho values(?,?,?)")
        .params(front.id(), name(front.code()), name(front.name()))
        .update();
  }

  public void grantWorkFront(UUID userId, UUID frontId) {
    jdbc.sql("insert into usuario_frente values(?,?) on conflict do nothing")
        .params(userId, frontId)
        .update();
  }
}
