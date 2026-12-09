package com.asagitech.management.analytics.adapters.out.persistence;

import com.asagitech.management.analytics.application.RadarStore;
import com.asagitech.management.analytics.domain.RadarMetrics.*;
import java.sql.Date;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.*;

@Repository
@Profile("!base")
public class JdbcRadarStore implements RadarStore {
  private final JdbcClient jdbc;

  public JdbcRadarStore(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  private static final String SELECT =
      "select s.*,c.nome as cause,c.quantidade as quantity from amostra_radar s left join"
          + " causa_amostra_radar c on c.amostra_id=s.id ";

  public Optional<Entry> find(UUID id) {
    return read(jdbc.sql(SELECT + "where s.id=? order by c.nome").param(id)).stream().findFirst();
  }

  public Entry insert(Sample s, UUID front, UUID actor) {
    jdbc.sql(
            "insert into"
                + " amostra_radar(id,equipamento_id,frente_trabalho_id,frota,periodo,horas_operacao,horas_reparo,falhas_resolvidas,fonte,registrada_por_id)"
                + " select ?,?,?,frota,?,?,?,?,?,? from equipamento where id=?")
        .params(
            s.id(),
            s.equipmentId(),
            front,
            Date.valueOf(s.period() + "-01"),
            s.operatingHours(),
            s.repairHours(),
            s.resolvedFailures(),
            s.sourceReference(),
            actor,
            s.equipmentId())
        .update();
    for (var c : s.causes())
      jdbc.sql("insert into causa_amostra_radar values(?,?,?)")
          .params(s.id(), c.name(), c.quantity())
          .update();
    return find(s.id()).orElseThrow();
  }

  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  public List<Entry> list(UUID front, UUID equipment, String from, String to) {
    var sql = SELECT + "where s.frente_trabalho_id=:front and s.periodo>=:from and s.periodo<:to";
    if (equipment != null) sql += " and s.equipamento_id=:equipment";
    var q =
        jdbc.sql(sql + " order by s.periodo,s.equipamento_id,s.id,c.nome")
            .param("front", front)
            .param("from", Date.valueOf(from + "-01"))
            .param("to", Date.valueOf(to + "-01"));
    if (equipment != null) q.param("equipment", equipment);
    return read(q);
  }

  private List<Entry> read(JdbcClient.StatementSpec query) {
    var rows = query.query().listOfRows();
    var samples = new LinkedHashMap<UUID, Map<String, Object>>();
    var causes = new HashMap<UUID, List<Cause>>();
    for (var row : rows) {
      UUID id = (UUID) row.get("id");
      samples.putIfAbsent(id, row);
      var list = causes.computeIfAbsent(id, k -> new ArrayList<>());
      if (row.get("cause") != null)
        list.add(new Cause((String) row.get("cause"), ((Number) row.get("quantity")).longValue()));
    }
    var result = new ArrayList<Entry>();
    samples.forEach(
        (id, row) ->
            result.add(
                new Entry(
                    new Sample(
                        id,
                        (UUID) row.get("equipamento_id"),
                        row.get("periodo").toString().substring(0, 7),
                        ((Number) row.get("horas_operacao")).doubleValue(),
                        ((Number) row.get("horas_reparo")).doubleValue(),
                        ((Number) row.get("falhas_resolvidas")).longValue(),
                        (String) row.get("fonte"),
                        causes.get(id)),
                    (UUID) row.get("frente_trabalho_id"),
                    (String) row.get("frota"))));
    return result;
  }
}
