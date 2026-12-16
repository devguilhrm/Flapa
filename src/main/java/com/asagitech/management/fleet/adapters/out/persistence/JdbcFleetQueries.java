package com.asagitech.management.fleet.adapters.out.persistence;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.fleet.application.FleetQueries;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcFleetQueries implements FleetQueries {
  private final JdbcClient jdbc;
  private final AccessPolicy access;

  public JdbcFleetQueries(JdbcClient jdbc, AccessPolicy access) {
    this.jdbc = jdbc;
    this.access = access;
  }

  @org.springframework.transaction.annotation.Transactional(readOnly = true,
      isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
  public Page equipment(String subject, Filter filter) {
    int limit = filter.limit(), offset = filter.offset();
    if (limit < 1 || limit > 100 || offset < 0)
      throw new IllegalArgumentException("Paginação inválida.");
    access.requireWorkFront(access.actor(subject), filter.front());
    String from = " from equipamento e join modelo_equipamento m on m.id=e.modelo_id"
        + " join fabricante f on f.id=m.fabricante_id join categoria_equipamento c on c.id=m.categoria_id"
        + " join lotacao_equipamento l on l.equipamento_id=e.id join frente_trabalho ft on ft.id=l.frente_trabalho_id";
    var where = new StringBuilder(" where l.frente_trabalho_id=? and l.fim is null");
    var parameters = new ArrayList<Object>();
    parameters.add(filter.front());
    if (!filter.includeInactive() && filter.active() == null) where.append(" and e.ativo");
    criterion(where, parameters, "e.ativo", filter.active());
    criterion(where, parameters, "e.modelo_id", filter.modelId());
    criterion(where, parameters, "m.fabricante_id", filter.manufacturerId());
    criterion(where, parameters, "m.categoria_id", filter.categoryId());
    if (filter.fleetNumber() != null) criterion(where, parameters, "e.frota", filter.fleetNumber().strip().toUpperCase(Locale.ROOT));
    if (filter.licensePlate() != null) criterion(where, parameters, "e.placa", filter.licensePlate().replaceAll("[\\s-]", "").toUpperCase(Locale.ROOT));
    if (filter.assetNumber() != null) criterion(where, parameters, "e.patrimonio", filter.assetNumber().strip().toUpperCase(Locale.ROOT));
    if (filter.plateEnding() != null) criterion(where, parameters, "right(e.placa,1)", filter.plateEnding());
    if (filter.query() != null && !filter.query().isBlank()) {
      if (filter.query().length() > 255) throw new IllegalArgumentException("Busca maior que o permitido.");
      where.append(" and strpos(lower(concat_ws(' ',e.frota,e.placa,e.patrimonio,e.numero_serie,m.nome,f.nome,c.nome)),lower(?))>0");
      parameters.add(filter.query().strip());
    }
    long total = jdbc.sql("select count(*)" + from + where).params(parameters.toArray()).query(Long.class).single();
    String select = """
        select e.id,e.frota as "fleetNumber",e.modelo_id as "modelId",m.nome as "modelName",
        m.categoria_id as "categoryId",c.nome as "categoryName",m.fabricante_id as "manufacturerId",
        f.nome as "manufacturerName",ft.id as "workFrontId",ft.nome as "workFrontName",
        e.ativo as active,e.versao as version,e.patrimonio as "assetNumber",e.placa as "licensePlate",
        e.numero_serie as "serialNumber",e.qr_token as "qrToken",e.ano_fabricacao as "manufactureYear",
        e.codigo_interno as "internalCode",e.disponibilidade as availability,e.operacao as operation
        """;
    parameters.add(limit); parameters.add(offset);
    var items = jdbc.sql(select + from + where + " order by e.frota,e.id limit ? offset ?")
        .params(parameters.toArray()).query().listOfRows();
    return new Page(items, total, limit, offset);
  }

  private void criterion(StringBuilder where, List<Object> parameters, String column, Object value) {
    if (value != null) { where.append(" and ").append(column).append("=?"); parameters.add(value); }
  }
}
