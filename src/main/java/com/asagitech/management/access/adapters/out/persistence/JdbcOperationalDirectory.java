package com.asagitech.management.access.adapters.out.persistence;

import com.asagitech.management.access.application.OperationalDirectory;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@Profile("mvp-no-auth & !base")
public class JdbcOperationalDirectory implements OperationalDirectory {
  private final JdbcClient jdbc;
  public JdbcOperationalDirectory(JdbcClient jdbc) { this.jdbc = jdbc; }

  @Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
  public List<User> users() {
    var fronts = new HashMap<UUID, List<Front>>();
    jdbc.sql("""
        select uf.usuario_id, f.id, f.codigo, f.nome from usuario_frente uf
        join frente_trabalho f on f.id = uf.frente_trabalho_id
        join usuario u on u.id = uf.usuario_id where u.ativo order by f.nome, f.id
        """).query((row, index) -> {
          fronts.computeIfAbsent(row.getObject("usuario_id", UUID.class), ignored -> new ArrayList<>())
              .add(new Front(row.getObject("id", UUID.class), row.getString("codigo"), row.getString("nome")));
          return row.getObject("usuario_id", UUID.class);
        }).list();
    return jdbc.sql("""
        select u.id, u.nome, coalesce(p.perfil, 'tecnico') perfil from usuario u
        left join usuario_perfil_operacional p on p.usuario_id = u.id
        where u.ativo order by u.nome, u.id
        """).query((row, index) -> new User(row.getObject("id", UUID.class), row.getString("nome"),
            row.getString("perfil"), List.copyOf(fronts.getOrDefault(row.getObject("id", UUID.class), List.of()))))
        .list();
  }
}
