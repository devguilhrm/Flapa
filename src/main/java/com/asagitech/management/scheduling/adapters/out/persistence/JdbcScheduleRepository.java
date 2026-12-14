package com.asagitech.management.scheduling.adapters.out.persistence;

import com.asagitech.management.platform.api.BusinessException;
import com.asagitech.management.scheduling.application.ScheduleExecution;
import com.asagitech.management.scheduling.application.ScheduleRepository;
import java.sql.*;
import java.time.Instant;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcScheduleRepository implements ScheduleRepository {

  private static final String REQUEST_COLUMNS =
      """
      r.id as request_id,r.solicitante_id as request_requested_by,r.motivo as request_reason,
      r.situacao as request_state,r.decisor_id as request_decided_by,r.motivo_decisao as request_decision_reason,
      r.solicitado_em as request_requested_at,r.decidido_em as request_decided_at
      """;
  private static final String CONTEXT =
      """
      select a.*,e.frota,m.nome as equipment_name,c.nome as category_name,
      u.nome as responsible_name,f.nome as front_name,checklist.nome as checklist_name,
      """
          + REQUEST_COLUMNS
          + """
          from agendamento_ordem_servico a join equipamento e on e.id=a.equipamento_id
          join modelo_equipamento m on m.id=e.modelo_id join categoria_equipamento c on c.id=m.categoria_id
          join usuario u on u.id=a.responsavel_id join frente_trabalho f on f.id=a.frente_trabalho_id
          left join versao_checklist v on v.id=a.versao_checklist_id left join modelo_checklist checklist on checklist.id=v.modelo_checklist_id
          left join lateral(select * from pedido_cancelamento_agendamento p where p.agendamento_id=a.id
            order by p.solicitado_em desc,p.id desc limit 1) r on true
          """;
  private final JdbcClient jdbc;
  private final com.asagitech.management.fleet.api.EquipmentAccess fleet;

  public JdbcScheduleRepository(
      JdbcClient jdbc, com.asagitech.management.fleet.api.EquipmentAccess fleet) {
    this.jdbc = jdbc;
    this.fleet = fleet;
  }

  @Override
  public Optional<Execution> execution(UUID id) {
    return jdbc.sql("select * from execucao_agendamento where agendamento_id=?")
        .param(id)
        .query((row, index) ->
            new Execution(
                row.getObject("ordem_servico_id", UUID.class),
                row.getObject("revisao_id", UUID.class),
                row.getObject("versao_checklist_id", UUID.class),
                row.getObject("ator_id", UUID.class),
                row.getLong("versao_base")))
        .optional();
  }

  @Override
  public void start(UUID id, Execution execution) {
    jdbc.sql("update agendamento_ordem_servico set versao=versao+1 where id=? and versao=?")
        .params(id, execution.baseVersion())
        .update();
    jdbc.sql(
            """
            insert into execucao_agendamento
            (agendamento_id, ordem_servico_id, revisao_id, versao_checklist_id, ator_id, versao_base)
            values (?, ?, ?, ?, ?, ?)
            """)
        .params(
            id,
            execution.orderId(),
            execution.revisionId(),
            execution.checklistVersionId(),
            execution.actorId(),
            execution.baseVersion())
        .update();
  }

  @Override
  public Optional<Reservation> find(UUID id, boolean lock) {
    return lock ? lockForChange(id, null) : readReservation(id, false);
  }

  @Override
  public Optional<Reservation> lockForChange(UUID id, UUID replacementEquipment) {
    var equipment =
        jdbc.sql("select equipamento_id from agendamento_ordem_servico where id=?")
            .param(id)
            .query(UUID.class)
            .optional();
    if (equipment.isEmpty()) return Optional.empty();
    var equipmentIds = new TreeSet<UUID>();
    equipmentIds.add(equipment.get());
    if (replacementEquipment != null) equipmentIds.add(replacementEquipment);
    equipmentIds.forEach(fleet::lock);
    var row = readReservation(id, true);
    if (row.isPresent() && !equipmentIds.contains(row.get().equipmentId()))
      throw new BusinessException(
          BusinessException.Kind.CONFLICT, "VERSION_CONFLICT", "Reserva alterada.");
    return row;
  }

  private Optional<Reservation> readReservation(UUID id, boolean lock) {
    return jdbc.sql(CONTEXT + " where a.id=?" + (lock ? " for update of a" : ""))
        .param(id)
        .query(this::map)
        .optional();
  }

  @Override
  public void insert(Reservation row) {
    jdbc.sql(
            "insert into"
                + " agendamento_ordem_servico(id,equipamento_id,frente_trabalho_id,responsavel_id,inicio_previsto,fim_previsto,situacao,versao,versao_checklist_id,operador,nao_conformidade_id)"
                + " values(?,?,?,?,?,?,'RESERVED',1,?,?,?)")
        .params(
            row.id(),
            row.equipmentId(),
            row.workFrontId(),
            row.responsibleId(),
            Timestamp.from(row.startsAt()),
            Timestamp.from(row.endsAt()),
            row.context().checklistVersionId(),
            row.context().operator(),
            row.context().nonconformityId())
        .update();
  }

  @Override
  public void fulfill(
      com.asagitech.management.scheduling.domain.Reservation reservation,
      UUID orderId,
      UUID reportId) {
    jdbc.sql(
            "update agendamento_ordem_servico set"
                + " situacao=?,ordem_servico_id=?,relatorio_id=?,versao=? where id=?")
        .params(reservation.status(), orderId, reportId, reservation.version(), reservation.id())
        .update();
  }

  @Override
  public void cancel(
      com.asagitech.management.scheduling.domain.Reservation reservation, String reason) {
    jdbc.sql(
            "update agendamento_ordem_servico set"
                + " situacao=?,motivo_cancelamento=?,versao=? where id=?")
        .params(reservation.status(), reason, reservation.version(), reservation.id())
        .update();
  }

  @Override
  public void restore(com.asagitech.management.scheduling.domain.Reservation reservation) {
    jdbc.sql(
            "update agendamento_ordem_servico set"
                + " situacao=?,motivo_cancelamento=null,versao=? where id=?")
        .params(reservation.status(), reservation.version(), reservation.id())
        .update();
  }

  @Override
  public void reschedule(
      com.asagitech.management.scheduling.domain.Reservation reservation,
      UUID responsible,
      ScheduleExecution execution) {
    jdbc.sql(
            """
            update agendamento_ordem_servico
            set equipamento_id=?, versao_checklist_id=?, operador=?, responsavel_id=?,
                inicio_previsto=?, fim_previsto=?, versao=?
            where id=?
            """)
        .params(
            execution.equipmentId(),
            execution.checklistVersionId(),
            execution.operator(),
            responsible,
            Timestamp.from(reservation.startsAt()),
            Timestamp.from(reservation.endsAt()),
            reservation.version(),
            reservation.id())
        .update();
  }

  @Override
  public void recordChange(UUID id, UUID actor, long version, String action, String reason) {
    jdbc.sql(
            """
            insert into historico_agendamento
                (id, agendamento_id, ator_id, acao, motivo, versao, equipamento_id, frente_trabalho_id,
                 responsavel_id, inicio_previsto, fim_previsto, situacao, versao_checklist_id, operador)
            select ?, id, ?, ?, ?, versao, equipamento_id, frente_trabalho_id,
                   responsavel_id, inicio_previsto, fim_previsto, situacao, versao_checklist_id, operador
            from agendamento_ordem_servico where id=? and versao=?
            """)
        .params(UUID.randomUUID(), actor, action, reason, id, version)
        .update();
  }

  @Override
  public boolean matchesChange(UUID id, long version, String action, String reason) {
    return jdbc.sql(
            "select exists(select 1 from historico_agendamento where agendamento_id=? and versao=?"
                + " and acao=? and motivo=?)")
        .params(id, version, action, reason)
        .query(Boolean.class)
        .single();
  }

  @Override
  public List<HistoryEvent> history(UUID id) {
    return jdbc.sql(
            """
            select h.*,u.nome as actor_name from historico_agendamento h join usuario u on u.id=h.ator_id
            where h.agendamento_id=? order by h.versao,h.id
            """)
        .param(id)
        .query((row, index) ->
            new HistoryEvent(
                row.getObject("id", UUID.class),
                row.getObject("ator_id", UUID.class),
                row.getString("actor_name"),
                row.getString("acao"),
                row.getString("motivo"),
                row.getLong("versao"),
                instant(row, "ocorrido_em"),
                mapSnapshot(row)))
        .list();
  }

  private Snapshot mapSnapshot(ResultSet row) throws SQLException {
    UUID equipment = row.getObject("equipamento_id", UUID.class);
    if (equipment == null) return null;
    return new Snapshot(
        equipment,
        row.getObject("frente_trabalho_id", UUID.class),
        row.getObject("responsavel_id", UUID.class),
        instant(row, "inicio_previsto"),
        instant(row, "fim_previsto"),
        row.getString("situacao"),
        row.getObject("versao_checklist_id", UUID.class),
        row.getString("operador"));
  }

  @Override
  public Optional<CancellationRequest> request(UUID id, UUID scheduleId) {
    return jdbc.sql(
            "select "
                + REQUEST_COLUMNS
                + " from pedido_cancelamento_agendamento r where r.id=? and r.agendamento_id=?")
        .params(id, scheduleId)
        .query((row, index) -> mapRequest(row))
        .optional();
  }

  @Override
  public void requestCancellation(
      UUID id, UUID requestId, UUID actor, String reason, long version) {
    jdbc.sql(
            "insert into"
                + " pedido_cancelamento_agendamento(id,agendamento_id,solicitante_id,motivo,situacao)"
                + " values (?,?,?,?,'PENDING')")
        .params(requestId, id, actor, reason)
        .update();
    jdbc.sql("update agendamento_ordem_servico set versao=? where id=?")
        .params(version, id)
        .update();
  }

  @Override
  public void decideCancellation(
      com.asagitech.management.scheduling.domain.Reservation reservation,
      UUID requestId,
      UUID actor,
      boolean approved,
      String reason) {
    jdbc.sql(
            "update pedido_cancelamento_agendamento set"
                + " situacao=?,decisor_id=?,motivo_decisao=?,decidido_em=now() where id=? and"
                + " agendamento_id=? and situacao='PENDING'")
        .params(approved ? "APPROVED" : "REJECTED", actor, reason, requestId, reservation.id())
        .update();
    if (approved) cancel(reservation, reason);
    else
      jdbc.sql("update agendamento_ordem_servico set versao=? where id=?")
          .params(reservation.version(), reservation.id())
          .update();
  }

  @Override
  public List<Reservation> list(
      UUID front, Instant from, Instant to, UUID responsible, int limit, int offset) {
    var query =
        jdbc.sql(
                CONTEXT
                    + " where a.frente_trabalho_id=:front and a.inicio_previsto>=:from and"
                    + " a.inicio_previsto<:to"
                    + (responsible == null ? "" : " and a.responsavel_id=:responsible")
                    + " order by a.inicio_previsto,a.id limit :limit offset :offset")
            .param("front", front)
            .param("from", Timestamp.from(from))
            .param("to", Timestamp.from(to))
            .param("limit", limit)
            .param("offset", offset);
    if (responsible != null) query.param("responsible", responsible);
    return query.query(this::map).list();
  }

  private Reservation map(ResultSet row, int index) throws SQLException {
    return new Reservation(
        row.getObject("id", UUID.class),
        row.getObject("equipamento_id", UUID.class),
        row.getObject("frente_trabalho_id", UUID.class),
        row.getObject("responsavel_id", UUID.class),
        row.getTimestamp("inicio_previsto").toInstant(),
        row.getTimestamp("fim_previsto").toInstant(),
        row.getString("situacao"),
        row.getObject("ordem_servico_id", UUID.class),
        row.getString("motivo_cancelamento"),
        row.getLong("versao"),
        mapRequest(row),
        new Context(
            row.getString("frota"),
            row.getString("equipment_name"),
            row.getString("category_name"),
            row.getString("responsible_name"),
            row.getString("front_name"),
            row.getObject("versao_checklist_id", UUID.class),
            row.getString("checklist_name"),
            row.getString("operador"),
            row.getObject("nao_conformidade_id", UUID.class),
            row.getObject("relatorio_id", UUID.class)));
  }

  private CancellationRequest mapRequest(ResultSet row) throws SQLException {
    UUID id = row.getObject("request_id", UUID.class);
    return id == null
        ? null
        : new CancellationRequest(
            id,
            row.getObject("request_requested_by", UUID.class),
            row.getString("request_reason"),
            row.getString("request_state"),
            row.getObject("request_decided_by", UUID.class),
            row.getString("request_decision_reason"),
            instant(row, "request_requested_at"),
            instant(row, "request_decided_at"));
  }

  private Instant instant(ResultSet row, String column) throws SQLException {
    var timestamp = row.getTimestamp(column);
    return timestamp == null ? null : timestamp.toInstant();
  }
}
