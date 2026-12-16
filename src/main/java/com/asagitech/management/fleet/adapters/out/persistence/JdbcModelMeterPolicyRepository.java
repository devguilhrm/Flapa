package com.asagitech.management.fleet.adapters.out.persistence;
import com.asagitech.management.fleet.api.MeterConfiguration;
import com.asagitech.management.fleet.api.MeterConfiguration.Mode;
import com.asagitech.management.fleet.application.ModelMeterPolicyRepository;
import com.asagitech.management.platform.api.BusinessException;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
@Repository
@Profile("!base")
public class JdbcModelMeterPolicyRepository implements ModelMeterPolicyRepository {
  private final JdbcClient jdbc;
  public JdbcModelMeterPolicyRepository(JdbcClient jdbc) { this.jdbc=jdbc; }
  private void requireModel(UUID modelId,boolean lock) {
    if(jdbc.sql("select id from modelo_equipamento where id=?" +(lock?" for update":""))
        .param(modelId).query(UUID.class).optional().isEmpty())
      throw new BusinessException(BusinessException.Kind.NOT_FOUND,"MODEL_NOT_FOUND","Modelo não encontrado.");
  }
  public void lockModel(UUID modelId) { requireModel(modelId,true); }
  public Optional<Policy> find(UUID id) {
    return jdbc.sql("select * from politica_medidor_modelo where id=?").param(id).query((r,i)->
      new Policy(r.getObject("id",UUID.class),r.getObject("modelo_id",UUID.class),r.getLong("versao")-1,
        Mode.valueOf(r.getString("horimetro")),Mode.valueOf(r.getString("hodometro")),r.getString("motivo"),r.getObject("ator_id",UUID.class))).optional();
  }
  public MeterConfiguration current(UUID modelId) {
    requireModel(modelId,false);
    return jdbc.sql("select * from politica_medidor_modelo where modelo_id=? order by versao desc limit 1")
      .param(modelId).query((r,i)->new MeterConfiguration(r.getObject("id",UUID.class),r.getLong("versao"),
        Mode.valueOf(r.getString("horimetro")),Mode.valueOf(r.getString("hodometro"))))
      .optional().orElseGet(MeterConfiguration::unconfigured);
  }
  public MeterConfiguration append(Policy p) {
    jdbc.sql("insert into politica_medidor_modelo(id,modelo_id,versao,horimetro,hodometro,motivo,ator_id) values (?,?,?,?,?,?,?)")
      .params(p.id(),p.modelId(),p.baseVersion()+1,p.hourMeter().name(),p.odometer().name(),p.reason(),p.actorId()).update();
    return new MeterConfiguration(p.id(),p.baseVersion()+1,p.hourMeter(),p.odometer());
  }
}
