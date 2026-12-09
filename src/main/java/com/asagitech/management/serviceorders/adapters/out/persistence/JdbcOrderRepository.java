package com.asagitech.management.serviceorders.adapters.out.persistence;

import com.asagitech.management.serviceorders.application.*;
import com.asagitech.management.serviceorders.domain.ServiceOrder;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcOrderRepository implements OrderRepository {
  private final JdbcClient jdbc;
  private final com.asagitech.management.platform.api.EventOutbox outbox;
  private final com.asagitech.management.fleet.api.EquipmentAccess fleet;

  public JdbcOrderRepository(
      JdbcClient jdbc,
      com.asagitech.management.fleet.api.EquipmentAccess fleet,
      com.asagitech.management.platform.api.EventOutbox outbox) {
    this.jdbc = jdbc;
    this.outbox = outbox;
    this.fleet = fleet;
  }

  @Override
  public UUID lockEquipmentWorkFront(UUID id) {
    return fleet.lockActive(id).workFrontId();
  }

  @Override
  public Optional<OrderDetails> find(UUID id) {
    return jdbc.sql("select * from ordem_servico where id = ?")
        .param(id)
        .query(this::map)
        .optional();
  }

  @Override
  @org.springframework.transaction.annotation.Transactional(
      readOnly = true,
      isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
  public OrderPage search(
      UUID front,
      UUID equipmentId,
      ServiceOrder.Status status,
      Instant from,
      Instant to,
      int limit,
      int offset) {
    String where = " where frente_trabalho_id=:front";
    var params = new HashMap<String, Object>();
    params.put("front", front);
    if (equipmentId != null) {
      where += " and equipamento_id=:equipment";
      params.put("equipment", equipmentId);
    }
    if (status != null) {
      where += " and situacao=:status";
      params.put("status", status.name());
    }
    if (from != null) {
      where += " and aberta_em>=:from";
      params.put("from", Timestamp.from(from));
    }
    if (to != null) {
      where += " and aberta_em<:to";
      params.put("to", Timestamp.from(to));
    }
    long total =
        jdbc.sql("select count(*) from ordem_servico" + where)
            .params(params)
            .query(Long.class)
            .single();
    var items =
        jdbc.sql(
                "select * from ordem_servico"
                    + where
                    + " order by aberta_em,id limit :limit offset :offset")
            .params(params)
            .param("limit", limit)
            .param("offset", offset)
            .query(this::map)
            .list();
    return new OrderPage(items, total, limit, offset);
  }

  @Override
  public void insert(OrderDetails order) {
    jdbc.sql(
            """
insert into ordem_servico(id,equipamento_id,frente_trabalho_id,criada_por_id,aberta_em,situacao,versao)
values (?, ?, ?, ?, ?, ?, ?)
""")
        .params(
            order.id(),
            order.equipmentId(),
            order.workFrontId(),
            order.createdBy(),
            Timestamp.from(order.openedAt()),
            order.status().name(),
            order.version())
        .update();
  }

  @Override
  public boolean cancel(ServiceOrder order, long expectedVersion) {
    return jdbc.sql(
                """
update ordem_servico set situacao='CANCELLED', motivo_cancelamento=?, cancelada_em=?, versao=versao+1
where id=? and versao=? and situacao='OPEN'
""")
            .params(
                order.cancellationReason(),
                Timestamp.from(order.cancelledAt()),
                order.id(),
                expectedVersion)
            .update()
        == 1;
  }

  @Override
  public void recordEvent(
      UUID orderId, UUID actorId, long version, String type, Instant occurredAt) {
    jdbc.sql("insert into auditoria values (?, ?, ?, ?, ?, ?)")
        .params(UUID.randomUUID(), actorId, orderId, type, version, Timestamp.from(occurredAt))
        .update();
    outbox.append(orderId, version, orderId, actorId, type);
  }

  @Override
  public Map<String, Object> history(UUID id) {
    return Map.of(
        "revisions",
            jdbc.sql(
                    "select id,numero as number,situacao as status,versao as version,sha256 as"
                        + " hash,revisao_origem_id as \"sourceRevisionId\",motivo_retificacao as"
                        + " reason,criada_em as \"createdAt\",selada_em as \"sealedAt\" from"
                        + " revisao_ordem_servico where ordem_servico_id=? order by numero")
                .param(id)
                .query()
                .listOfRows(),
        "events",
            jdbc.sql(
                    "select acao as type,ator_id as \"actorId\",ocorrido_em as \"occurredAt\" from"
                        + " auditoria where ordem_servico_id=? order by ocorrido_em,id")
                .param(id)
                .query()
                .listOfRows(),
        "nonconformities",
            jdbc.sql(
                    "select n.* from nao_conformidade n join resposta_ordem_servico a on"
                        + " a.id=n.resposta_origem_id join revisao_ordem_servico r on"
                        + " r.id=a.revisao_id where r.ordem_servico_id=? order by n.aberta_em,n.id")
                .param(id)
                .query()
                .listOfRows());
  }

  private OrderDetails map(ResultSet row, int index) throws SQLException {
    Timestamp cancelled = row.getTimestamp("cancelada_em");
    return new OrderDetails(
        row.getObject("id", UUID.class),
        row.getObject("equipamento_id", UUID.class),
        row.getObject("frente_trabalho_id", UUID.class),
        row.getObject("criada_por_id", UUID.class),
        row.getTimestamp("aberta_em").toInstant(),
        ServiceOrder.Status.valueOf(row.getString("situacao")),
        row.getLong("versao"),
        row.getString("motivo_cancelamento"),
        cancelled == null ? null : cancelled.toInstant());
  }
}
