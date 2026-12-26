package com.asagitech.management.fleet.adapters.out.persistence;
import com.asagitech.management.fleet.application.ReleaseRepository;
import com.asagitech.management.fleet.domain.OperationalDecision;
import java.sql.*;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
@Repository @Profile("!base")
public class JdbcReleaseRepository implements ReleaseRepository {
  public record Snapshot(int version,Map<UUID,Long> facts) {}
  private final JdbcClient jdbc;private final tools.jackson.databind.ObjectMapper json;
  public JdbcReleaseRepository(JdbcClient jdbc,tools.jackson.databind.ObjectMapper json) {this.jdbc=jdbc;this.json=json;}
  private static final String CONTEXT="""
      select d.*,r.ordem_servico_id as order_id,u.nome as actor_name,
      (r.situacao='SEALED' and o.situacao<>'CANCELLED' and not exists(select 1 from revisao_ordem_servico newer
        where newer.ordem_servico_id=o.id and newer.numero>r.numero)) as valid_basis,
      exists(select 1 from historico_equipamento h where h.equipamento_id=d.equipamento_id
        and h.versao>d.versao_equipamento and h.acao='DEACTIVATED') as deactivated_after
      from liberacao_equipamento d join revisao_ordem_servico r on r.id=d.revisao_id
      join ordem_servico o on o.id=r.ordem_servico_id join usuario u on u.id=d.ator_id
      """;
  private Saved map(ResultSet row,int index) throws SQLException {
    var snapshot=json.readValue(row.getString("base_impedimentos"),Snapshot.class);
    var decision=new OperationalDecision(row.getObject("id",UUID.class),row.getObject("equipamento_id",UUID.class),
        row.getObject("revisao_id",UUID.class),row.getObject("ator_id",UUID.class),row.getObject("frente_trabalho_id",UUID.class),
        row.getLong("versao_equipamento"),row.getBoolean("liberado"),row.getString("motivo"),row.getTimestamp("decidido_em").toInstant(),
        row.getObject("substitui_id",UUID.class),snapshot.facts());
    return new Saved(decision,row.getObject("order_id",UUID.class),row.getString("actor_name"),row.getBoolean("valid_basis"),row.getBoolean("deactivated_after"));
  }
  @Override public Optional<Saved> find(UUID id) {return jdbc.sql(CONTEXT+" where d.id=?").param(id).query(this::map).optional();}
  @Override public Optional<Saved> latest(UUID id) {return jdbc.sql(CONTEXT+" where d.equipamento_id=? order by d.versao_equipamento desc limit 1").param(id).query(this::map).optional();}
  @Override public void insert(OperationalDecision d) {
    jdbc.sql("""
        insert into liberacao_equipamento(id,equipamento_id,revisao_id,ator_id,frente_trabalho_id,versao_equipamento,
          liberado,motivo,decidido_em,substitui_id,base_impedimentos) values(?,?,?,?,?,?,?,?,?,?,cast(? as jsonb))
        """).params(d.id(),d.equipmentId(),d.revisionId(),d.actorId(),d.workFrontId(),d.equipmentVersion(),
          d.released(),d.reason(),Timestamp.from(d.decidedAt()),d.supersedesId(),json.writeValueAsString(new Snapshot(1,d.impediments()))).update();
  }
  private static final String SCOPE=" where d.equipamento_id=:equipment and exists(select 1 from usuario_frente f where f.usuario_id=:actor and f.frente_trabalho_id=d.frente_trabalho_id)";
  @Override public List<Saved> history(UUID equipment,UUID actor,int limit,int offset) {
    return jdbc.sql(CONTEXT+SCOPE+" order by d.versao_equipamento desc limit :limit offset :offset")
        .param("equipment",equipment).param("actor",actor).param("limit",limit).param("offset",offset).query(this::map).list();
  }
  @Override public long count(UUID equipment,UUID actor) {
    return jdbc.sql("select count(*) from liberacao_equipamento d"+SCOPE).param("equipment",equipment).param("actor",actor).query(Long.class).single();
  }
}
