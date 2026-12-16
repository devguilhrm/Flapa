package com.asagitech.management.fleet.adapters.out.persistence;

import com.asagitech.management.fleet.application.EquipmentRepository;
import com.asagitech.management.fleet.domain.Equipment;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Persiste equipamento, lotação e trilha usando a transação do caso de uso. */
@Repository
@Profile("!base")
public class JdbcEquipmentRepository implements EquipmentRepository {
  private final JdbcClient jdbc;

  public JdbcEquipmentRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public boolean matches(UUID id, long version, String action, String reason) {
    return jdbc.sql(
            "select exists(select 1 from historico_equipamento where equipamento_id=? and versao=?"
                + " and acao=? and motivo is not distinct from cast(? as text))")
        .params(id, version, action, reason)
        .query(Boolean.class)
        .single();
  }

  public Optional<Equipment> find(UUID id, boolean lock) {
    if (lock)
      jdbc.sql("select id from equipamento where id=? for update")
          .param(id)
          .query(UUID.class)
          .optional();
    return jdbc.sql(
            """
select e.*,l.frente_trabalho_id from equipamento e join lotacao_equipamento l on l.equipamento_id=e.id
where e.id=? and l.fim is null
""")
        .param(id)
        .query(
            (r, n) ->
                new Equipment(
                    id,
                    r.getObject("modelo_id", UUID.class),
                    r.getObject("frente_trabalho_id", UUID.class),
                    r.getString("frota"),
                    r.getBoolean("ativo"),
                    r.getLong("versao"),
                    new com.asagitech.management.fleet.domain.EquipmentIdentification(
                        r.getString("patrimonio"), r.getString("placa"), r.getString("numero_serie"), r.getString("qr_token"), r.getObject("ano_fabricacao", Integer.class), r.getString("codigo_interno")),
                    r.getString("disponibilidade") == null ? null : Equipment.Availability.valueOf(r.getString("disponibilidade")),
                    r.getString("operacao") == null ? null : Equipment.Operation.valueOf(r.getString("operacao"))))
        .optional();
  }

  public void insert(Equipment e, UUID actor, Instant now) {
    jdbc.sql("insert into equipamento(id,modelo_id,frota,ativo,versao,patrimonio,placa,numero_serie,qr_token,ano_fabricacao,codigo_interno) values(?,?,?,?,?,?,?,?,?,?,?)")
        .params(e.id(), e.modelId(), e.fleetNumber(), e.active(), e.version(),
            e.identification().assetNumber(), e.identification().licensePlate(), e.identification().serialNumber(), e.identification().qrToken(), e.identification().manufactureYear(), e.identification().internalCode())
        .update();
    allocate(e, now);
    history(e, actor, "CREATED", null, now);
  }

  public void save(
      Equipment before, Equipment after, UUID actor, String action, String reason, Instant now) {
    jdbc.sql("""
        update equipamento set modelo_id=?,frota=?,ativo=?,versao=?,patrimonio=?,placa=?,
        numero_serie=?,qr_token=?,ano_fabricacao=?,codigo_interno=?,disponibilidade=?,operacao=? where id=?
        """)
        .params(after.modelId(), after.fleetNumber(), after.active(), after.version(),
            after.identification().assetNumber(), after.identification().licensePlate(),
            after.identification().serialNumber(), after.identification().qrToken(),
            after.identification().manufactureYear(), after.identification().internalCode(),
            after.availability() == null ? null : after.availability().name(),
            after.operation() == null ? null : after.operation().name(), after.id())
        .update();
    if (!before.workFrontId().equals(after.workFrontId())) {
      jdbc.sql("update lotacao_equipamento set fim=? where equipamento_id=? and fim is null")
          .params(Timestamp.from(now), after.id())
          .update();
      allocate(after, now);
    }
    history(after, actor, action, reason, now);
  }

  private void allocate(Equipment e, Instant now) {
    jdbc.sql("insert into lotacao_equipamento values(?,?,?,?,null)")
        .params(UUID.randomUUID(), e.id(), e.workFrontId(), Timestamp.from(now))
        .update();
  }

  private void history(Equipment e, UUID actor, String action, String reason, Instant now) {
    jdbc.sql("""
        insert into historico_equipamento
        (id,equipamento_id,ator_id,acao,motivo,versao,ocorrido_em,disponibilidade,operacao)
        values(?,?,?,?,?,?,?,?,?)
        """)
        .params(UUID.randomUUID(), e.id(), actor, action, reason, e.version(), Timestamp.from(now),
            action.equals("AVAILABILITY_CHANGED") ? e.availability().name() : null,
            action.equals("OPERATION_CHANGED") ? e.operation().name() : null)
        .update();
  }

  public List<Allocation> allocations(UUID id) {
    return jdbc.sql("select * from lotacao_equipamento where equipamento_id=? order by inicio,id")
        .param(id)
        .query(
            (r, n) ->
                new Allocation(
                    r.getObject("id", UUID.class),
                    r.getObject("frente_trabalho_id", UUID.class),
                    r.getTimestamp("inicio").toInstant(),
                    r.getTimestamp("fim") == null ? null : r.getTimestamp("fim").toInstant()))
        .list();
  }

  public List<Map<String, Object>> history(UUID id) {
    return jdbc.sql(
            "select ator_id as \"actorId\",acao as action,motivo as reason,versao as"
                + " version,ocorrido_em as \"occurredAt\",disponibilidade as availability,operacao as operation"
                + " from historico_equipamento where"
                + " equipamento_id=? order by versao")
        .param(id)
        .query()
        .listOfRows();
  }

  public List<Map<String, Object>> references(String kind, int limit, int offset) {
    String sql =
        switch (kind) {
          case "manufacturers" -> "select id,nome as name from fabricante";
          case "categories" -> "select id,nome as name from categoria_equipamento";
          case "models" ->
              "select id,nome as name,fabricante_id as \"manufacturerId\",categoria_id as"
                  + " \"categoryId\" from modelo_equipamento";
          default -> throw new IllegalArgumentException("Catálogo inválido.");
        };
    return jdbc.sql(sql + " order by name,id limit ? offset ?")
        .params(limit, offset)
        .query()
        .listOfRows();
  }
}
