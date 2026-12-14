package com.asagitech.management.checklists.adapters.out.persistence;

import com.asagitech.management.checklists.application.*;
import com.asagitech.management.platform.api.BusinessException;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.ObjectMapper;
import java.sql.*;
import java.util.*;

@Repository
@Profile("!base")
public class JdbcChecklistDraftRepository implements ChecklistDraftRepository {
  private final JdbcClient jdbc;
  private final ObjectMapper json;
  public JdbcChecklistDraftRepository(JdbcClient jdbc, ObjectMapper json) { this.jdbc = jdbc; this.json = json; }
  public void lock(UUID id, UUID author) {
    jdbc.sql("insert into rascunho_modelo_checklist(id,autor_id) values (?,?) on conflict(id) do nothing")
        .params(id, author).update();
    UUID owner = jdbc.sql("select autor_id from rascunho_modelo_checklist where id=? for update")
        .param(id).query(UUID.class).single();
    if (!owner.equals(author)) throw new BusinessException(BusinessException.Kind.NOT_FOUND, "DRAFT_NOT_FOUND", "Rascunho não encontrado.");
  }
  public Optional<ChecklistDraft> version(UUID id, long version) {
    return jdbc.sql("select * from versao_rascunho_checklist where rascunho_id=? and numero=?")
        .params(id, version).query(this::map).optional();
  }
  public Optional<ChecklistDraft> current(UUID id, UUID author) {
    return jdbc.sql("""
        select v.* from versao_rascunho_checklist v join rascunho_modelo_checklist r on r.id=v.rascunho_id
        where r.id=? and r.autor_id=? order by v.numero desc limit 1
        """).params(id, author).query(this::map).optional();
  }
  public List<ChecklistDraft> list(UUID author, int limit, int offset) {
    return jdbc.sql("""
        select v.* from rascunho_modelo_checklist r
        join lateral (select * from versao_rascunho_checklist s where s.rascunho_id=r.id order by numero desc limit 1) v on true
        where r.autor_id=? and not exists(select 1 from versao_checklist p where p.id=(v.definicao->>'versionId')::uuid)
        order by v.salva_em desc,r.id limit ? offset ?
        """).params(author, limit, offset).query(this::map).list();
  }
  public boolean published(UUID version) {
    return jdbc.sql("select exists(select 1 from versao_checklist where id=?)").param(version).query(Boolean.class).single();
  }
  public void append(ChecklistDraft draft) {
    jdbc.sql("insert into versao_rascunho_checklist(rascunho_id,numero,definicao,salva_em) values (?,?,?::jsonb,?)")
        .params(draft.id(), draft.version(), json.writeValueAsString(draft.definition()), Timestamp.from(draft.updatedAt())).update();
  }
  private ChecklistDraft map(ResultSet row, int index) throws SQLException {
    return new ChecklistDraft(row.getObject("rascunho_id", UUID.class), row.getLong("numero"),
        json.readValue(row.getString("definicao"), ChecklistPublication.Checklist.class), row.getTimestamp("salva_em").toInstant());
  }
}
