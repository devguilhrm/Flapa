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
}
