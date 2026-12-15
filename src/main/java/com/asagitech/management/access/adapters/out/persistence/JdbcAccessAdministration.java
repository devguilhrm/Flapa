package com.asagitech.management.access.adapters.out.persistence;

import com.asagitech.management.access.application.AccessAdministration;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcAccessAdministration implements AccessAdministration {
  private final JdbcClient jdbc;

  public JdbcAccessAdministration(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  private String name(String value) {
    if (value == null || value.isBlank() || value.length() > 120)
      throw new IllegalArgumentException("Informe um nome de até 120 caracteres.");
    return value.strip();
  }

  public void createUser(User user) {
    Objects.requireNonNull(user.id(),"Informe a identidade do usuário.");
    String role=user.role()==null ? "tecnico" : user.role();
    if(!java.util.List.of("administrador","tecnico").contains(role)) throw new IllegalArgumentException("Perfil operacional inválido.");
    String subject=name(user.subject()), username=name(user.name());
    int inserted=jdbc.sql("insert into usuario values(?,?,?,true) on conflict(id) do nothing")
        .params(user.id(),subject,username).update();
    if(inserted==0) {
      boolean same=jdbc.sql("select exists(select 1 from usuario u left join usuario_perfil_operacional p on p.usuario_id=u.id where u.id=? and u.identidade_externa=? and u.nome=? and u.ativo and coalesce(p.perfil,'tecnico')=?)")
          .params(user.id(),subject,username,role).query(Boolean.class).single();
      if(!same) throw conflict();
    }
    jdbc.sql("insert into usuario_perfil_operacional values(?,?) on conflict do nothing").params(user.id(),role).update();
  }
  public boolean createWorkFront(WorkFront front) {
    Objects.requireNonNull(front.id(),"Informe a identidade da frente.");
    String code=name(front.code()), title=name(front.name());
    if(code.length()>40) throw new IllegalArgumentException("Informe código de frente de até 40 caracteres.");
    int inserted=jdbc.sql("insert into frente_trabalho values(?,?,?) on conflict(id) do nothing").params(front.id(),code,title).update();
    if(inserted==0 && !jdbc.sql("select exists(select 1 from frente_trabalho where id=? and codigo=? and nome=?)").params(front.id(),code,title).query(Boolean.class).single()) throw conflict();
    return inserted==1;
  }
  private com.asagitech.management.platform.api.BusinessException conflict() {
    return new com.asagitech.management.platform.api.BusinessException(com.asagitech.management.platform.api.BusinessException.Kind.CONFLICT,"IDEMPOTENCY_CONFLICT","Identidade já utilizada por outro cadastro.");
  }
  public void grantWorkFront(UUID userId, UUID frontId) {
    jdbc.sql("insert into usuario_frente values(?,?) on conflict do nothing").params(userId,frontId).update();
  }
}