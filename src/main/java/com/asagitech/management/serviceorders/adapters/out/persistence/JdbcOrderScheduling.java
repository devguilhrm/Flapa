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

  public UUID requireExecuted(
      UUID order, UUID equipment, UUID front, UUID responsible, UUID checklist) {
    jdbc.sql("select id from ordem_servico where id=? for update")
        .param(order)
        .query(UUID.class)
        .optional();
    return jdbc.sql(
            """
            select r.id from ordem_servico o
            join revisao_ordem_servico r on r.id=(select id from revisao_ordem_servico
                where ordem_servico_id=o.id order by numero desc limit 1)
            where o.id=:order and o.equipamento_id=:equipment and o.frente_trabalho_id=:front
                and o.responsavel_id=:responsible and o.situacao='COMPLETED' and r.situacao='SEALED'
                and (cast(:checklist as uuid) is null or r.versao_checklist_id=:checklist)
                and exists(select 1 from confirmacao_manifesto c where c.revisao_id=r.id
                    and c.signatario_id=o.responsavel_id and c.hash_conteudo=r.sha256)
            """)
        .param("order", order)
        .param("equipment", equipment)
        .param("front", front)
        .param("responsible", responsible)
        .param("checklist", checklist, java.sql.Types.OTHER)
        .query(UUID.class)
        .optional()
        .orElseThrow(() ->
            new BusinessException(
                BusinessException.Kind.CONFLICT,
                "SCHEDULE_ORDER_INCOMPATIBLE",
                "Selecione uma inspeção concluída e confirmada do equipamento e responsável da programação."));
  }
}
