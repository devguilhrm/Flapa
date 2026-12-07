package com.asagitech.management.fleet.adapters.out.persistence;

import com.asagitech.management.fleet.api.EquipmentAccess;
import com.asagitech.management.platform.api.BusinessException;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Publica somente identidade e contexto; não expõe o agregado de Frota. */
@Repository
@Profile("!base")
public class JdbcEquipmentAccess implements EquipmentAccess {
  private final JdbcClient jdbc;

  public JdbcEquipmentAccess(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public void lock(UUID id) {
    jdbc.sql("select id from equipamento where id=? for update")
        .param(id)
        .query(UUID.class)
        .optional()
        .orElseThrow(this::missing);
  }

  public Snapshot lockActive(UUID id) {
    lock(id);
    var result = current(id);
    if (!result.active()) throw missing();
    return result;
  }

  public Snapshot current(UUID id) {
    return jdbc.sql(
            """
select e.id,l.frente_trabalho_id,m.categoria_id,e.ativo from equipamento e
join modelo_equipamento m on m.id=e.modelo_id join lotacao_equipamento l on l.equipamento_id=e.id
where e.id=? and l.fim is null
""")
        .param(id)
        .query(
            (r, n) ->
                new Snapshot(
                    id, r.getObject(2, UUID.class), r.getObject(3, UUID.class), r.getBoolean(4)))
        .optional()
        .orElseThrow(this::missing);
  }

  private BusinessException missing() {
    return new BusinessException(
        BusinessException.Kind.NOT_FOUND,
        "EQUIPMENT_NOT_FOUND",
        "Equipamento ativo não encontrado.");
  }
}
