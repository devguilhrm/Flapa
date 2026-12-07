package com.asagitech.management.catalog.adapters.out.persistence;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.catalog.api.CatalogQueries;
import com.asagitech.management.platform.api.BusinessException;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcCatalogQueries implements CatalogQueries {
  private final JdbcClient jdbc;
  private final AccessPolicy access;

  public JdbcCatalogQueries(JdbcClient jdbc, AccessPolicy access) {
    this.jdbc = jdbc;
    this.access = access;
  }

  @Override
  public List<Map<String, Object>> workFronts(String subject) {
    return jdbc.sql(
            "select f.id,f.codigo as code,f.nome as name from frente_trabalho f join usuario_frente"
                + " u on u.frente_trabalho_id=f.id where u.usuario_id=? order by f.codigo")
        .param(access.actor(subject))
        .query()
        .listOfRows();
  }

  @Override
  public List<Map<String, Object>> equipment(String subject, UUID front, int limit, int offset) {
    if (limit < 1 || limit > 100 || offset < 0)
      throw new IllegalArgumentException("Paginação inválida.");
    access.requireWorkFront(access.actor(subject), front);
    return jdbc.sql(
            """
            select e.id,e.frota as "fleetNumber",e.modelo_id as "modelId",m.nome as "modelName",m.categoria_id as "categoryId"
            from equipamento e join modelo_equipamento m on m.id=e.modelo_id join lotacao_equipamento l on l.equipamento_id=e.id
            where l.frente_trabalho_id=? and l.fim is null and e.ativo order by e.frota,e.id limit ? offset ?
            """)
        .params(front, limit, offset)
        .query()
        .listOfRows();
  }

  @Override
  public List<Map<String, Object>> checklists(String subject, UUID equipment) {
    UUID front =
        jdbc.sql(
                "select frente_trabalho_id from lotacao_equipamento where equipamento_id=? and fim"
                    + " is null")
            .param(equipment)
            .query(UUID.class)
            .optional()
            .orElseThrow(() ->
                new BusinessException(
                    BusinessException.Kind.NOT_FOUND,
                    "EQUIPMENT_NOT_FOUND",
                    "Equipamento não encontrado."));
    access.requireWorkFront(access.actor(subject), front);
    return jdbc.sql(
            """
            select v.id,v.numero as number,c.nome as name from versao_checklist v join modelo_checklist c on c.id=v.modelo_checklist_id
            join modelo_equipamento m on m.categoria_id=c.categoria_id join equipamento e on e.modelo_id=m.id
            where e.id=? and e.ativo and v.situacao='PUBLISHED' order by c.nome,v.id
            """)
        .param(equipment)
        .query()
        .listOfRows();
  }

  @Override
  public Map<String, Object> checklist(String subject, UUID equipment, UUID version) {
    var result =
        new LinkedHashMap<>(
            checklists(subject, equipment).stream()
                .filter(v -> version.equals(v.get("id")))
                .findFirst()
                .orElseThrow(() ->
                    new BusinessException(
                        BusinessException.Kind.NOT_FOUND,
                        "CHECKLIST_NOT_FOUND",
                        "Checklist publicado não encontrado.")));
    result.put(
        "items",
        jdbc.sql(
                """
                select i.id,g.titulo as "groupTitle",i.codigo as code,i.descricao as description,i.obrigatorio as required,
                  i.permite_nao_aplicavel as "allowsNotApplicable",i.exige_observacao_nao_conformidade as "observationRequired",
                  i.exige_evidencia_nao_conformidade as "evidenceRequired"
                from item_checklist i join grupo_checklist g on g.id=i.grupo_id where g.versao_id=? order by g.ordem,i.ordem
                """)
            .param(version)
            .query()
            .listOfRows());
    return result;
  }

  @Override
  public List<Map<String, Object>> classifications(String subject, String kind) {
    access.actor(subject);
    String table =
        switch (kind) {
          case "components" -> "componente";
          case "defect-types" -> "tipo_defeito";
          default -> throw new IllegalArgumentException("Catálogo inválido.");
        };
    return jdbc.sql("select id,nome as name from " + table + " order by nome,id")
        .query()
        .listOfRows();
  }

  @Override
  public List<Map<String, Object>> users(String subject, UUID front) {
    access.requireWorkFront(access.actor(subject), front);
    return jdbc.sql(
            "select u.id,u.nome as name from usuario u join usuario_frente f on f.usuario_id=u.id"
                + " where f.frente_trabalho_id=? and u.ativo order by u.nome,u.id")
        .param(front)
        .query()
        .listOfRows();
  }
}
