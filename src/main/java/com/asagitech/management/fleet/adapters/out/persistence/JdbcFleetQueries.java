package com.asagitech.management.fleet.adapters.out.persistence;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.fleet.application.FleetQueries;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcFleetQueries implements FleetQueries {
  private final JdbcClient jdbc;
  private final AccessPolicy access;

  public JdbcFleetQueries(JdbcClient jdbc, AccessPolicy access) {
    this.jdbc = jdbc;
    this.access = access;
  }

  public List<Map<String, Object>> equipment(String subject, UUID front, int limit, int offset) {
    if (limit < 1 || limit > 100 || offset < 0)
      throw new IllegalArgumentException("Paginação inválida.");
    access.requireWorkFront(access.actor(subject), front);
    return jdbc.sql(
            """
select e.id,e.frota as "fleetNumber",e.modelo_id as "modelId",m.nome as "modelName",m.categoria_id as "categoryId"
from equipamento e join modelo_equipamento m on m.id=e.modelo_id join lotacao_equipamento l on l.equipamento_id=e.id
where l.frente_trabalho_id=? and l.fim is null and e.ativo order by e.frota,e.id limit ? offset ?
""")
        .params(front, limit, offset)
        .query()
        .listOfRows();
  }
}
