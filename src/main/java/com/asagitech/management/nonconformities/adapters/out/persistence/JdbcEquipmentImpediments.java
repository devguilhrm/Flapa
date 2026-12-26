package com.asagitech.management.nonconformities.adapters.out.persistence;
import com.asagitech.management.nonconformities.api.EquipmentImpediments;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
@Repository @Profile("!base")
public class JdbcEquipmentImpediments implements EquipmentImpediments {
  private final JdbcClient jdbc;
  public JdbcEquipmentImpediments(JdbcClient jdbc) { this.jdbc=jdbc; }
  @Override public Facts forEquipment(UUID equipmentId) {
    var versions=new HashMap<UUID,Long>(); var active=new HashSet<UUID>();
    jdbc.sql("""
        select n.id,n.versao,n.situacao from nao_conformidade n
        join resposta_ordem_servico a on a.id=n.resposta_origem_id
        join revisao_ordem_servico r on r.id=a.revisao_id
        join ordem_servico o on o.id=r.ordem_servico_id
        where o.equipamento_id=? and n.criticidade in ('HIGH','CRITICAL')
        """).param(equipmentId).query().listOfRows().forEach(row -> {
      UUID id=(UUID)row.get("id"); versions.put(id,((Number)row.get("versao")).longValue());
      if (!Set.of("COMPLETED","CANCELLED").contains(row.get("situacao"))) active.add(id);
    });
    return new Facts(versions,active);
  }
}
