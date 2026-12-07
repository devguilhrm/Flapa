package com.asagitech.management.access.adapters.out.persistence;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.access.application.AccessDirectory;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcAccessDirectory implements AccessDirectory {
  private final JdbcClient jdbc;
  private final AccessPolicy access;

  public JdbcAccessDirectory(JdbcClient jdbc, AccessPolicy access) {
    this.jdbc = jdbc;
    this.access = access;
  }

  public List<Map<String, Object>> users(String subject, UUID front) {
    access.requireWorkFront(access.actor(subject), front);
    return jdbc.sql(
            "select u.id,u.nome as name from usuario u join usuario_frente f on f.usuario_id=u.id"
                + " where f.frente_trabalho_id=? and u.ativo order by u.nome,u.id")
        .param(front)
        .query()
        .listOfRows();
  }

  public List<Map<String, Object>> workFronts(String subject) {
    return jdbc.sql(
            "select f.id,f.codigo as code,f.nome as name from frente_trabalho f join usuario_frente"
                + " u on u.frente_trabalho_id=f.id where u.usuario_id=? order by f.codigo")
        .param(access.actor(subject))
        .query()
        .listOfRows();
  }
}
