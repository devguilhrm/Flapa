package com.asagitech.management.nonconformities.adapters.out.persistence;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.nonconformities.application.ClassificationQueries;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcClassificationQueries implements ClassificationQueries {
  private final JdbcClient jdbc;
  private final AccessPolicy access;

  public JdbcClassificationQueries(JdbcClient jdbc, AccessPolicy access) {
    this.jdbc = jdbc;
    this.access = access;
  }

  public List<Map<String, Object>> classifications(String subject, String kind) {
    access.actor(subject);
    String table =
        switch (kind) {
          case "components" -> "componente";
          case "defect-types" -> "tipo_defeito";
          default -> throw new IllegalArgumentException("Catálogo inválido.");
        };
    return jdbc.sql("select id,nome as name from " + table + " order by nome,id")
        .query()
        .listOfRows();
  }
}
