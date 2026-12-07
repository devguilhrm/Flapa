package com.asagitech.management.fleet.adapters.out.persistence;

import com.asagitech.management.fleet.application.FleetCatalogCommands;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcFleetCatalogCommands implements FleetCatalogCommands {
  private final JdbcClient jdbc;

  public JdbcFleetCatalogCommands(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  private String name(String value) {
    if (value == null || value.isBlank() || value.length() > 120)
      throw new IllegalArgumentException("Informe um nome de até 120 caracteres.");
    return value.strip();
  }

  public void createManufacturer(NamedEntity manufacturer) {
    jdbc.sql("insert into fabricante values(?,?)")
        .params(manufacturer.id(), name(manufacturer.name()))
        .update();
  }

  public void createCategory(NamedEntity category) {
    jdbc.sql("insert into categoria_equipamento values(?,?)")
        .params(category.id(), name(category.name()))
        .update();
  }

  public void createModel(Model model) {
    jdbc.sql("insert into modelo_equipamento values(?,?,?,?)")
        .params(model.id(), model.manufacturerId(), model.categoryId(), name(model.name()))
        .update();
  }
}
