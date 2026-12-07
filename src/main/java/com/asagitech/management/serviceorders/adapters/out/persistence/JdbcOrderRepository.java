package com.asagitech.management.serviceorders.adapters.out.persistence;

import static com.asagitech.management.platform.api.BusinessException.Kind.NOT_FOUND;

import com.asagitech.management.platform.api.BusinessException;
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

  public JdbcOrderRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  public UUID lockEquipmentWorkFront(UUID equipmentId) {
    jdbc.sql("select id from equipamento where id = ? and ativo for update")
        .param(equipmentId)
        .query(UUID.class)
        .optional()
        .orElseThrow(() ->
            new BusinessException(
                NOT_FOUND, "EQUIPMENT_NOT_FOUND", "Equipamento ativo não encontrado."));
    return jdbc.sql(
            "select frente_trabalho_id from lotacao_equipamento where equipamento_id = ? and fim is"
                + " null")
        .param(equipmentId)
        .query(UUID.class)
        .optional()
        .orElseThrow(() ->
            new BusinessException(
                NOT_FOUND, "ALLOCATION_NOT_FOUND", "Equipamento sem lotação ativa."));
  }

  @Override
  public Optional<OrderDetails> find(UUID id) {
    return jdbc.sql("select * from ordem_servico where id = ?")
        .param(id)
        .query(this::map)
        .optional();
  }

  @Override
  public List<OrderDetails> list(UUID front, int limit, int offset) {
    return jdbc.sql(
            "select * from ordem_servico where frente_trabalho_id = ? order by aberta_em, id limit"
                + " ? offset ?")
        .params(front, limit, offset)
        .query(this::map)
        .list();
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
    UUID eventId = UUID.randomUUID();
    jdbc.sql(
            """
            insert into evento_saida(id, tipo_evento, agregado_id, versao_agregado, conteudo, criado_em)
            values (?, ?, ?, ?, jsonb_build_object('eventId', cast(? as text), 'orderId', cast(? as text),
            'actorId', cast(? as text), 'version', cast(? as bigint), 'type', cast(? as text)), ?)
            """)
        .params(
            eventId,
            type,
            orderId,
            version,
            eventId.toString(),
            orderId.toString(),
            actorId.toString(),
            version,
            type,
            Timestamp.from(occurredAt))
        .update();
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
