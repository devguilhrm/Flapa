package com.asagitech.management.nonconformities.adapters.out.persistence;

import com.asagitech.management.nonconformities.api.InspectionOutcome;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository @Profile("!base")
public class JdbcInspectionOutcome implements InspectionOutcome {
  private final JdbcClient jdbc;
  public JdbcInspectionOutcome(JdbcClient jdbc) {this.jdbc=jdbc;}
  @Override public Outcome forOrder(UUID id) {
    return jdbc.sql("""
        select n.id,n.criticidade from nao_conformidade n join nao_conformidade_revisao l on l.nao_conformidade_id=n.id
        join resposta_ordem_servico a on a.id=l.resposta_id join revisao_ordem_servico r on r.id=a.revisao_id
        where a.condicao='NONCONFORMING' and r.id=(select id from revisao_ordem_servico where ordem_servico_id=? order by numero desc limit 1)
        order by case n.criticidade when 'CRITICAL' then 4 when 'HIGH' then 3 when 'MEDIUM' then 2 else 1 end desc,n.id limit 1
        """).param(id).query((row,index)->new Outcome(row.getObject("id",UUID.class),row.getString("criticidade")))
        .optional().orElseGet(()->new Outcome(null,"INFO"));
  }
}
