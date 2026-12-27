package com.asagitech.management.serviceorders.adapters.out.persistence;

import com.asagitech.management.serviceorders.application.OccurrenceRepository;
import java.sql.Timestamp;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.*;

@Repository
@Profile("!base")
public class JdbcOccurrenceRepository implements OccurrenceRepository {
  // Uma ocorrência é o par resposta/NC na revisão. Respostas NC ainda não seladas não inventam uma
  // NC.
  private static final String SOURCE =
      """
      from resposta_ordem_servico a join revisao_ordem_servico r on r.id=a.revisao_id
      join ordem_servico o on o.id=r.ordem_servico_id
      join equipamento e on e.id=o.equipamento_id join modelo_equipamento m on m.id=e.modelo_id
      join item_checklist i on i.id=a.item_id
      left join nao_conformidade_revisao link on link.resposta_id=a.id
      left join nao_conformidade n on n.id=link.nao_conformidade_id
      left join componente c on c.id=n.componente_id left join tipo_defeito d on d.id=n.tipo_defeito_id
      left join usuario responsible on responsible.id=n.responsavel_id
      """;
  private final JdbcClient jdbc;

  public JdbcOccurrenceRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  public Page search(UUID front, UUID owner, Filter filter) {
    var params = new HashMap<String, Object>();
    params.put("front", front);
    String where = " where o.frente_trabalho_id=:front and a.condicao='NONCONFORMING'";
    if (owner != null) {
      where += " and coalesce(o.responsavel_id,o.criada_por_id)=:owner";
      params.put("owner", owner);
    }
    if (filter.equipmentId() != null) {
      where += " and o.equipamento_id=:equipment";
      params.put("equipment", filter.equipmentId());
    }
    if (filter.status() != null) {
      where += " and coalesce(n.situacao,'UNCLASSIFIED')=:status";
      params.put("status", filter.status());
    }
    if (filter.severity() != null) {
      where += " and n.criticidade=:severity";
      params.put("severity", filter.severity());
    }
    if (filter.from() != null) {
      where += " and a.respondida_em>=:from";
      params.put("from", Timestamp.from(filter.from()));
    }
    if (filter.to() != null) {
      where += " and a.respondida_em<:to";
      params.put("to", Timestamp.from(filter.to()));
    }
    if (filter.query() != null && !filter.query().isBlank()) {
      where +=
          " and position(:query in lower(concat_ws('"
              + " ',a.id::text,o.id::text,n.id::text,e.frota,m.nome,i.descricao,a.observacao,n.descricao,c.nome,d.nome,responsible.nome)))>0";
      params.put("query", filter.query().strip().toLowerCase(Locale.ROOT));
    }
    long total =
        jdbc.sql("select count(*) " + SOURCE + where).params(params).query(Long.class).single();
    var rows =
        jdbc.sql(
                """
                select a.id as response_id,r.id as revision_id,o.id as order_id,o.equipamento_id,n.id as nc_id,
                  e.frota,m.nome as equipment_name,i.descricao as item_description,
                  coalesce(n.descricao,a.observacao) as description,n.criticidade,coalesce(n.situacao,'UNCLASSIFIED') as state,
                  c.nome as component_name,d.nome as defect_name,responsible.nome as responsible_name,
                  n.prazo_conclusao_em,a.respondida_em
                """
                    + SOURCE
                    + where
                    + " order by a.respondida_em desc,a.id,n.id limit :limit offset :offset")
            .params(params)
            .param("limit", filter.limit())
            .param("offset", filter.offset())
            .query((row, index) -> {
              UUID response = row.getObject("response_id", UUID.class),
                  nc = row.getObject("nc_id", UUID.class);
              var deadline = row.getTimestamp("prazo_conclusao_em");
              return new Entry(
                  response + ":" + (nc == null ? "unclassified" : nc),
                  response,
                  row.getObject("revision_id", UUID.class),
                  row.getObject("order_id", UUID.class),
                  row.getObject("equipamento_id", UUID.class),
                  nc,
                  row.getString("frota"),
                  row.getString("equipment_name"),
                  row.getString("item_description"),
                  row.getString("description"),
                  row.getString("criticidade"),
                  row.getString("state"),
                  row.getString("component_name"),
                  row.getString("defect_name"),
                  row.getString("responsible_name"),
                  deadline == null ? null : deadline.toInstant(),
                  row.getTimestamp("respondida_em").toInstant());
            })
            .list();
    return new Page(rows, total, filter.limit(), filter.offset());
  }
}
