package com.asagitech.management;

import static org.junit.jupiter.api.Assertions.*;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.sql.Connection;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;

class PostgresMigrationIT {
  @Test
  void createsServiceOrderSchemaOnRealPostgres() throws Exception {
    try (var postgres = EmbeddedPostgres.builder().start()) {
      Flyway.configure().dataSource(postgres.getPostgresDatabase()).load().migrate();
      try (Connection connection = postgres.getPostgresDatabase().getConnection();
          var result =
              connection
                  .createStatement()
                  .executeQuery("select to_regclass('ordem_servico') is not null")) {
        assertTrue(result.next());
        assertTrue(result.getBoolean(1), "Migration must create service orders");
      }
      try (Connection connection = postgres.getPostgresDatabase().getConnection()) {
        var model =
            new StringBuilder(
                "// Generated from PostgreSQL after Flyway migrations. See SQL for triggers and"
                    + " checks.\n");
        var metadata = connection.getMetaData();
        var names = new java.util.ArrayList<String>();
        try (var tables = metadata.getTables(null, "public", "%", new String[] {"TABLE"})) {
          while (tables.next())
            if (!tables.getString("TABLE_NAME").equals("flyway_schema_history"))
              names.add(tables.getString("TABLE_NAME"));
        }
        java.util.Collections.sort(names);
        for (String table : names) {
          model.append("Table ").append(table).append(" {\n");
          var keys = new java.util.HashSet<String>();
          try (var primary = metadata.getPrimaryKeys(null, "public", table)) {
            while (primary.next()) keys.add(primary.getString("COLUMN_NAME"));
          }
          try (var columns = metadata.getColumns(null, "public", table, "%")) {
            while (columns.next()) {
              String name = columns.getString("COLUMN_NAME");
              String type = columns.getString("TYPE_NAME");
              model.append("  ").append(name).append(" ").append(type);
              var options = new java.util.ArrayList<String>();
              if (keys.size() == 1 && keys.contains(name)) options.add("pk");
              if (columns.getInt("NULLABLE") == 0) options.add("not null");
              if (!options.isEmpty())
                model.append(" [").append(String.join(", ", options)).append("]");
              model.append("\n");
            }
          }
          if (keys.size() > 1)
            model
                .append("  indexes {\n    (")
                .append(String.join(", ", new java.util.TreeSet<>(keys)))
                .append(") [pk]\n  }\n");
          model.append("}\n");
          try (var foreign = metadata.getImportedKeys(null, "public", table)) {
            while (foreign.next())
              model
                  .append("Ref: ")
                  .append(table)
                  .append(".")
                  .append(foreign.getString("FKCOLUMN_NAME"))
                  .append(" > ")
                  .append(foreign.getString("PKTABLE_NAME"))
                  .append(".")
                  .append(foreign.getString("PKCOLUMN_NAME"))
                  .append("\n");
          }
        }
        java.nio.file.Files.writeString(
            java.nio.file.Path.of("target/applied-model.dbml"), model.toString());
      }
    }
  }
}
