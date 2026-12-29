package com.asagitech.management.nonconformities.adapters.out.persistence;

import com.asagitech.management.nonconformities.application.ClassificationCatalog;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcClassificationCatalog implements ClassificationCatalog {
  private final JdbcClient jdbc;

  public JdbcClassificationCatalog(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  private String name(String value) {
    if (value == null || value.isBlank() || value.length() > 120)
      throw new IllegalArgumentException("Informe um nome de até 120 caracteres.");
    return value.strip();
  }

  public void createComponent(NamedEntity component) {
    jdbc.sql("insert into componente values(?,?)")
        .params(component.id(), name(component.name()))
        .update();
  }

  public void createDefectType(NamedEntity defectType) {
    jdbc.sql("insert into tipo_defeito values(?,?)")
        .params(defectType.id(), name(defectType.name()))
        .update();
  }
}
