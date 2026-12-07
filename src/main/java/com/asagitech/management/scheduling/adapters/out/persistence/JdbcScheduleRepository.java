package com.asagitech.management.scheduling.adapters.out.persistence;

import com.asagitech.management.platform.api.BusinessException;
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
  private final JdbcClient jdbc;

  public JdbcScheduleRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  public UUID lockEquipmentFront(UUID equipment) {
    jdbc.sql("select id from equipamento where id=? and ativo for update")
        .param(equipment)
        .query(UUID.class)
        .optional()
        .orElseThrow(
            () ->
                new BusinessException(
                    BusinessException.Kind.NOT_FOUND,
                    "EQUIPMENT_NOT_FOUND",
                    "Equipamento ativo não encontrado."));
    return jdbc.sql(
            "select frente_trabalho_id from lotacao_equipamento where equipamento_id=? and fim is"
                + " null")
        .param(equipment)
        .query(UUID.class)
        .optional()
        .orElseThrow(
            () ->
                new BusinessException(
                    BusinessException.Kind.INVALID,
                    "ALLOCATION_REQUIRED",
                    "Equipamento sem lotação."));
  }

  @Override
  public Optional<Reservation> find(UUID id, boolean lock) {
    if (lock) {
      var equipment =
          jdbc.sql("select equipamento_id from agendamento_ordem_servico where id=?")
              .param(id)
              .query(UUID.class)
              .optional();
      if (equipment.isPresent())
        jdbc.sql("select id from equipamento where id=? for update")
            .param(equipment.get())
            .query(UUID.class)
            .single();
    }
    return jdbc.sql(
            "select * from agendamento_ordem_servico where id=?" + (lock ? " for update" : ""))
        .param(id)
        .query(this::map)
        .optional();
  }

  @Override
  public void insert(Reservation row) {
    jdbc.sql(
            "insert into"
                + " agendamento_ordem_servico(id,equipamento_id,frente_trabalho_id,responsavel_id,inicio_previsto,fim_previsto,situacao,versao)"
                + " values(?,?,?,?,?,?,'RESERVED',1)")
        .params(
            row.id(),
            row.equipmentId(),
            row.workFrontId(),
            row.responsibleId(),
            Timestamp.from(row.startsAt()),
            Timestamp.from(row.endsAt()))
        .update();
  }

  @Override
  public void fulfill(
      com.asagitech.management.scheduling.domain.Reservation reservation, UUID orderId) {
    jdbc.sql(
            "update agendamento_ordem_servico set"
                + " situacao=?,ordem_servico_id=?,versao=? where id=?")
        .params(reservation.status(), orderId, reservation.version(), reservation.id())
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
  public List<Reservation> list(UUID front, Instant from, Instant to, int limit, int offset) {
    return jdbc.sql(
            "select * from agendamento_ordem_servico where frente_trabalho_id=? and"
                + " inicio_previsto>=? and inicio_previsto<? order by inicio_previsto,id limit ?"
                + " offset ?")
        .params(front, Timestamp.from(from), Timestamp.from(to), limit, offset)
        .query(this::map)
        .list();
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
        row.getLong("versao"));
  }
}
