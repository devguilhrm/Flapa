package com.asagitech.management.checklists.adapters.out.persistence;

import com.asagitech.management.checklists.api.ChecklistDefinition;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcChecklistDefinition implements ChecklistDefinition {
  private final JdbcClient jdbc;

  public JdbcChecklistDefinition(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public boolean eligible(UUID id, UUID category) {
    return jdbc.sql(
            "select exists(select 1 from versao_checklist v join modelo_checklist c on"
                + " c.id=v.modelo_checklist_id where v.id=? and c.categoria_id=? and"
                + " v.situacao='PUBLISHED')")
        .params(id, category)
        .query(Boolean.class)
        .single();
  }

  public List<Item> items(UUID id) {
    return jdbc.sql(
            "select i.* from item_checklist i join grupo_checklist g on g.id=i.grupo_id where"
                + " g.versao_id=? order by g.ordem,i.ordem")
        .param(id)
        .query(
            (r, n) ->
                new Item(
                    r.getObject("id", UUID.class),
                    r.getBoolean("obrigatorio"),
                    r.getBoolean("permite_nao_aplicavel"),
                    r.getBoolean("exige_observacao_nao_conformidade"),
                    r.getBoolean("exige_evidencia_nao_conformidade")))
        .list();
  }
}
