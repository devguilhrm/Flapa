package com.asagitech.management.serviceorders.adapters.out.persistence;

import com.asagitech.management.serviceorders.application.PreparationRepository;
import com.asagitech.management.serviceorders.domain.InspectionPreparation;
import java.sql.*;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcPreparationRepository implements PreparationRepository {
  private final JdbcClient jdbc;

  public JdbcPreparationRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public List<Reading> latestReadings(UUID equipmentId, UUID actorId, boolean manager) {
    return jdbc.sql("""
        with current_preparation as (
          select distinct on (o.id) p.*,o.id as order_id,o.equipamento_id,o.frente_trabalho_id
          from preparacao_revisao p
          join revisao_ordem_servico r on r.id=p.revisao_id
          join ordem_servico o on o.id=r.ordem_servico_id
          where o.equipamento_id=:equipment and (:manager or coalesce(o.responsavel_id,o.criada_por_id)=:actor)
            and exists(select 1 from usuario_frente uf where uf.usuario_id=:actor and uf.frente_trabalho_id=o.frente_trabalho_id)
          order by o.id,r.numero desc,p.versao_base desc
        )
        select distinct on (v.meter) v.meter,v.value::text as value,
          p.equipamento_id as "equipmentId",p.order_id as "orderId",p.revisao_id as "revisionId",
          p.id as "preparationId",p.frente_trabalho_id as "workFrontId",
          p.observada_em as "observedAt",p.recebida_em as "receivedAt"
        from current_preparation p
        cross join lateral (values ('HOUR_METER',p.horimetro),('ODOMETER',p.quilometragem)) v(meter,value)
        where v.value is not null and p.observada_em is not null
        order by v.meter,p.observada_em desc,p.recebida_em desc,p.id desc
        """).param("equipment", equipmentId).param("actor", actorId).param("manager", manager)
        .query(Reading.class).list();
  }

  public Optional<UUID> sourceRevision(UUID revisionId) {
    return jdbc.sql("select revisao_origem_id from revisao_ordem_servico where id=? and revisao_origem_id is not null")
        .param(revisionId).query(UUID.class).optional();
  }

  public Optional<Entry> find(UUID id) {
    return jdbc.sql("select * from preparacao_revisao where id=?")
        .param(id)
        .query(this::map)
        .optional();
  }

  public Optional<Entry> current(UUID revisionId) {
    return jdbc.sql(
            """
            with recursive lineage as (
              select id,revisao_origem_id,0 as depth from revisao_ordem_servico where id=?
              union all select r.id,r.revisao_origem_id,l.depth+1
              from revisao_ordem_servico r join lineage l on r.id=l.revisao_origem_id
            ) select p.* from preparacao_revisao p join lineage l on l.id=p.revisao_id
            order by l.depth,p.versao_base desc limit 1
            """)
        .param(revisionId)
        .query(this::map)
        .optional();
  }

  public List<InspectionPreparation> readingSequence(
      UUID equipmentId, UUID orderId, UUID revisionId) {
    return jdbc.sql(
            """
            select p.* from preparacao_revisao p
            join revisao_ordem_servico r on r.id=p.revisao_id
            join ordem_servico o on o.id=r.ordem_servico_id
            where o.equipamento_id=? and r.id=case when o.id=? then ? else (
              select candidate.id from revisao_ordem_servico candidate
              where candidate.ordem_servico_id=o.id and exists(
                select 1 from preparacao_revisao recorded where recorded.revisao_id=candidate.id)
              order by candidate.numero desc limit 1) end
            order by p.observada_em,p.recebida_em,p.id
            """)
        .params(equipmentId, orderId, revisionId)
        .query((row, index) -> map(row, index).details())
        .list();
  }

  public void append(
      UUID id, UUID revisionId, UUID actorId, long baseVersion, InspectionPreparation details, String correctionReason) {
    jdbc.sql(
            """
            insert into preparacao_revisao(id,revisao_id,ator_id,versao_base,local_execucao,operador,observacao,
              horimetro,quilometragem,observada_em,motivo_correcao) values(?,?,?,?,?,?,?,?,?,?,?)
            """)
        .params(
            id,
            revisionId,
            actorId,
            baseVersion,
            details.location(),
            details.operator(),
            details.notes(),
            details.hourMeter(),
            details.odometer(),
            details.observedAt() == null ? null : Timestamp.from(details.observedAt()), correctionReason)
        .update();
  }

  private Entry map(ResultSet row, int index) throws SQLException {
    var observed = row.getTimestamp("observada_em");
    return new Entry(
        row.getObject("id", UUID.class),
        row.getObject("revisao_id", UUID.class),
        row.getObject("ator_id", UUID.class),
        row.getLong("versao_base"),
        new InspectionPreparation(
            row.getString("local_execucao"),
            row.getString("operador"),
            row.getString("observacao"),
            row.getBigDecimal("horimetro"),
            row.getBigDecimal("quilometragem"),
            observed == null ? null : observed.toInstant()),
        row.getTimestamp("recebida_em").toInstant(), row.getString("motivo_correcao"));
  }
}
