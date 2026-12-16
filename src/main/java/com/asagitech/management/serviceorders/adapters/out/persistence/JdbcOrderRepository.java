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

  // Contrato de leitura documentado: contexto cadastral e revisão corrente, sem N+1 por linha.
  private static final String CONTEXT =
      """
      select o.*,e.frota,m.nome as equipment_name,manufacturer.nome as manufacturer_name,
        category.nome as category_name,front.nome as front_name,author.nome as author_name,
        responsible.nome as responsible_name,current_revision.id as revision_id,
        current_revision.numero as revision_number,
        current_revision.situacao as revision_status,current_revision.versao as revision_version,
        current_revision.versao_checklist_id as checklist_version_id,checklist.nome as checklist_name,
        case when current_revision.id is null then 0 else coalesce((
          select cast(100.0*count(*)/nullif((select count(*) from item_checklist i join grupo_checklist g
          on g.id=i.grupo_id where g.versao_id=current_revision.versao_checklist_id),0) as integer)
          from resposta_ordem_servico a where a.revisao_id=current_revision.id),0) end as progress
      """ + JdbcOrderRepository.CONTEXT_FROM;
  private static final String CONTEXT_FROM = """
      from ordem_servico o join equipamento e on e.id=o.equipamento_id
      join modelo_equipamento m on m.id=e.modelo_id
      join fabricante manufacturer on manufacturer.id=m.fabricante_id
      join categoria_equipamento category on category.id=m.categoria_id
      join frente_trabalho front on front.id=o.frente_trabalho_id
      join usuario author on author.id=o.criada_por_id
      left join usuario responsible on responsible.id=o.responsavel_id
      left join lateral (select * from revisao_ordem_servico r where r.ordem_servico_id=o.id
        order by r.numero desc limit 1) current_revision on true
      left join versao_checklist v on v.id=current_revision.versao_checklist_id
      left join modelo_checklist checklist on checklist.id=v.modelo_checklist_id
      """;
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
    return jdbc.sql(CONTEXT + " where o.id = ?").param(id).query(this::map).optional();
  }

  @Override
  public OrderDetails lock(UUID id) {
    return jdbc.sql(CONTEXT + " where o.id=? for update of o")
        .param(id)
        .query(this::map)
        .optional()
        .orElseThrow(() ->
            new com.asagitech.management.platform.api.BusinessException(
                com.asagitech.management.platform.api.BusinessException.Kind.NOT_FOUND,
                "ORDER_NOT_FOUND",
                "Inspeção não encontrada."));
  }

  @Override
  public boolean confirmedLatestRevision(UUID id, UUID actor) {
    return jdbc.sql(
            """
            select exists(select 1 from revisao_ordem_servico r
            join confirmacao_manifesto c on c.revisao_id=r.id and c.signatario_id=? and c.hash_conteudo=r.sha256
            where r.id=(select id from revisao_ordem_servico where ordem_servico_id=? order by numero desc limit 1)
            and r.situacao='SEALED')
            """)
        .params(actor, id)
        .query(Boolean.class)
        .single();
  }

  @Override
  public void saveExecution(ServiceOrder order, long expectedVersion) {
    int updated =
        jdbc.sql(
                """
                update ordem_servico set situacao=?,responsavel_id=?,iniciada_em=?,concluida_em=?,versao=?
                where id=? and versao=?
                """)
            .params(
                order.status().name(),
                order.responsibleId(),
                Timestamp.from(order.startedAt()),
                order.completedAt() == null ? null : Timestamp.from(order.completedAt()),
                order.version(),
                order.id(),
                expectedVersion)
            .update();
    if (updated != 1)
      throw new com.asagitech.management.platform.api.BusinessException(
          com.asagitech.management.platform.api.BusinessException.Kind.CONFLICT,
          "VERSION_CONFLICT",
          "A inspeção foi alterada.");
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
      UUID owner,
      String query,
      boolean latestFirst,
      int limit,
      int offset) {
    String where = " where o.frente_trabalho_id=:front";
    var params = new HashMap<String, Object>();
    params.put("front", front);
    if (owner != null) {
      where += " and coalesce(o.responsavel_id,o.criada_por_id)=:owner";
      params.put("owner", owner);
    }
    if (equipmentId != null) {
      where += " and o.equipamento_id=:equipment";
      params.put("equipment", equipmentId);
    }
    if (status != null) {
      where += " and o.situacao=:status";
      params.put("status", status.name());
    }
    if (from != null) {
      where += " and o.aberta_em>=:from";
      params.put("from", Timestamp.from(from));
    }
    if (to != null) {
      where += " and o.aberta_em<:to";
      params.put("to", Timestamp.from(to));
    }
    boolean searching = !query.isBlank();
    if (searching) {
      where += " and strpos(lower(concat_ws(' ',cast(o.id as text),e.frota,m.nome,manufacturer.nome,"
          + "coalesce(responsible.nome,author.nome),checklist.nome)),lower(:query))>0";
      params.put("query", query);
    }
    long total =
        jdbc.sql("select count(*)" + (searching ? CONTEXT_FROM : " from ordem_servico o") + where)
            .params(params)
            .query(Long.class)
            .single();
    String sort = latestFirst ? "o.aberta_em desc,o.id desc" : "o.aberta_em,o.id";
    var items =
        jdbc.sql(CONTEXT + where + " order by " + sort + " limit :limit offset :offset")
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
    return (jdbc.sql(
                """
                update ordem_servico set situacao='CANCELLED', motivo_cancelamento=?, cancelada_em=?, versao=versao+1
                where id=? and versao=? and situacao in ('OPEN','IN_PROGRESS')
                """)
            .params(
                order.cancellationReason(),
                Timestamp.from(order.cancelledAt()),
                order.id(),
                expectedVersion)
            .update()
        == 1);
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
        cancelled == null ? null : cancelled.toInstant(),
        row.getObject("responsavel_id", UUID.class),
        row.getTimestamp("iniciada_em") == null
            ? null
            : row.getTimestamp("iniciada_em").toInstant(),
        row.getTimestamp("concluida_em") == null
            ? null
            : row.getTimestamp("concluida_em").toInstant(),
        new OrderDetails.Context(
            row.getString("frota"),
            row.getString("equipment_name"),
            row.getString("manufacturer_name"),
            row.getString("category_name"),
            row.getString("front_name"),
            row.getString("author_name"),
            row.getString("responsible_name"),
            row.getObject("revision_id", UUID.class),
            row.getObject("revision_number", Integer.class),
            row.getString("revision_status"),
            row.getObject("revision_version", Long.class),
            row.getString("checklist_name"),
            row.getObject("checklist_version_id", UUID.class),
            row.getInt("progress")));
  }
}
