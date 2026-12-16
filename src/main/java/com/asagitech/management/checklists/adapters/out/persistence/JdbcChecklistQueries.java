package com.asagitech.management.checklists.adapters.out.persistence;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.checklists.application.ChecklistQueries;
import com.asagitech.management.platform.api.BusinessException;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcChecklistQueries implements ChecklistQueries {
  private final JdbcClient jdbc;
  private final AccessPolicy access;
  private final com.asagitech.management.fleet.api.EquipmentAccess fleet;

  public JdbcChecklistQueries(
      JdbcClient jdbc,
      AccessPolicy access,
      com.asagitech.management.fleet.api.EquipmentAccess fleet) {
    this.jdbc = jdbc;
    this.access = access;
    this.fleet = fleet;
  }

  public List<Map<String, Object>> checklists(String subject, UUID equipment) {
    var equipmentContext = fleet.current(equipment);
    UUID front = equipmentContext.workFrontId();
    access.requireWorkFront(access.actor(subject), front);
    return jdbc.sql(
            """
select v.id,v.numero as number,c.nome as name from versao_checklist v join modelo_checklist c on c.id=v.modelo_checklist_id
where c.categoria_id=? and ? and v.situacao='PUBLISHED' order by c.nome,v.id
""")
        .params(equipmentContext.categoryId(), equipmentContext.active())
        .query()
        .listOfRows();
  }

  @org.springframework.transaction.annotation.Transactional(readOnly = true,
      isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
  public CatalogPage catalog(String subject, UUID categoryId, String query, int limit, int offset) {
    access.actor(subject);
    if (limit < 1 || limit > 100 || offset < 0 || (query != null && query.length() > 255))
      throw new IllegalArgumentException("Verifique os filtros e a paginação.");
    String from = " from versao_checklist v join modelo_checklist m on m.id=v.modelo_checklist_id"
        + " join categoria_equipamento c on c.id=m.categoria_id"
        + " left join publicacao_checklist p on p.versao_id=v.id where v.situacao='PUBLISHED'";
    var parameters = new ArrayList<Object>();
    if (categoryId != null) { from += " and m.categoria_id=?"; parameters.add(categoryId); }
    if (query != null && !query.isBlank()) {
      from += " and strpos(lower(m.nome),lower(?))>0"; parameters.add(query.strip());
    }
    long total = jdbc.sql("select count(*)" + from).params(parameters.toArray()).query(Long.class).single();
    parameters.add(limit); parameters.add(offset);
    var items = jdbc.sql("""
        select v.id,v.numero as number,m.id as "modelId",m.nome as name,
          c.id as "categoryId",c.nome as "categoryName",v.situacao as status,
          p.autor_id as "publishedById",p.publicada_em as "publishedAt"
        """ + from + " order by m.nome,v.id limit ? offset ?")
        .params(parameters.toArray()).query().listOfRows();
    return new CatalogPage(items, total, limit, offset);
  }

  @org.springframework.transaction.annotation.Transactional(readOnly = true,
      isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
  public Map<String, Object> version(String subject, UUID id) {
    access.actor(subject);
    var result = new LinkedHashMap<>(jdbc.sql("""
        select v.id,v.numero as number,m.id as "modelId",m.nome as name,
          c.id as "categoryId",c.nome as "categoryName",v.situacao as status,
          p.autor_id as "publishedById",p.publicada_em as "publishedAt"
        from versao_checklist v join modelo_checklist m on m.id=v.modelo_checklist_id
        join categoria_equipamento c on c.id=m.categoria_id
        left join publicacao_checklist p on p.versao_id=v.id where v.id=? and v.situacao in ('PUBLISHED','ARCHIVED')
        """).param(id).query().listOfRows().stream().findFirst().orElseThrow(() -> new BusinessException(
            BusinessException.Kind.NOT_FOUND, "CHECKLIST_NOT_FOUND", "Checklist publicado não encontrado.")));
    var groups = jdbc.sql("select id,titulo as title from grupo_checklist where versao_id=? order by ordem,id")
        .param(id).query().listOfRows();
    var items = jdbc.sql("""
        select i.id,i.grupo_id as "groupId",i.codigo as code,i.descricao as description,i.instrucao as instruction,
          i.obrigatorio as required,i.permite_nao_aplicavel as "allowsNotApplicable",
          i.exige_observacao_nao_conformidade as "observationRequired",
          i.exige_evidencia_nao_conformidade as "evidenceRequired"
        from item_checklist i join grupo_checklist g on g.id=i.grupo_id
        where g.versao_id=? order by g.ordem,i.ordem,i.id
        """).param(id).query().listOfRows();
    result.put("groups", groups.stream().map(group -> {
      var value = new LinkedHashMap<>(group);
      value.put("items", items.stream().filter(item -> group.get("id").equals(item.get("groupId"))).toList());
      return value;
    }).toList());
    return result;
  }

  public Map<String, Object> checklist(String subject, UUID equipment, UUID version) {
    var result =
        new LinkedHashMap<>(
            checklists(subject, equipment).stream()
                .filter(v -> version.equals(v.get("id")))
                .findFirst()
                .orElseThrow(
                    () ->
                        new BusinessException(
                            BusinessException.Kind.NOT_FOUND,
                            "CHECKLIST_NOT_FOUND",
                            "Checklist publicado não encontrado.")));
    result.put(
        "items",
        jdbc.sql(
                """
select i.id,g.titulo as "groupTitle",i.codigo as code,i.descricao as description,i.instrucao as instruction,i.obrigatorio as required,
  i.permite_nao_aplicavel as "allowsNotApplicable",i.exige_observacao_nao_conformidade as "observationRequired",
  i.exige_evidencia_nao_conformidade as "evidenceRequired"
from item_checklist i join grupo_checklist g on g.id=i.grupo_id where g.versao_id=? order by g.ordem,i.ordem
""")
            .param(version)
            .query()
            .listOfRows());
    return result;
  }
}
