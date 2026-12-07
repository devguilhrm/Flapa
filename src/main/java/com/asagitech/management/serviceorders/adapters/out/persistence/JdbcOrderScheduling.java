package com.asagitech.management.serviceorders.adapters.out.persistence;

import com.asagitech.management.platform.api.BusinessException;
import com.asagitech.management.serviceorders.api.OrderScheduling;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcOrderScheduling implements OrderScheduling {
  private final JdbcClient jdbc;

  public JdbcOrderScheduling(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public void requireExecuted(UUID order, UUID equipment, UUID front) {
    jdbc.sql("select id from ordem_servico where id=? for update")
        .param(order)
        .query(UUID.class)
        .optional();
    if (!jdbc.sql(
            "select exists(select 1 from ordem_servico o where o.id=? and o.equipamento_id=? and"
                + " o.frente_trabalho_id=? and o.situacao='OPEN' and exists(select 1 from"
                + " revisao_ordem_servico r where r.ordem_servico_id=o.id and"
                + " r.situacao='SEALED'))")
        .params(order, equipment, front)
        .query(Boolean.class)
        .single())
      throw new BusinessException(
          BusinessException.Kind.CONFLICT,
          "INTEGRITY_CONFLICT",
          "A operação conflita com os dados existentes.");
  }
}
