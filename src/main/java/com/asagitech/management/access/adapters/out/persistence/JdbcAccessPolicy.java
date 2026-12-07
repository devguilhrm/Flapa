package com.asagitech.management.access.adapters.out.persistence;

import static com.asagitech.management.platform.api.BusinessException.Kind.FORBIDDEN;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.BusinessException;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcAccessPolicy implements AccessPolicy {
  private final JdbcClient jdbc;

  public JdbcAccessPolicy(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  public UUID actor(String subject) {
    return jdbc.sql("select id from usuario where identidade_externa = ? and ativo")
        .param(subject)
        .query(UUID.class)
        .optional()
        .orElseThrow(
            () -> new BusinessException(FORBIDDEN, "USER_INACTIVE", "Usuário sem acesso ativo."));
  }

  @Override
  public void requireWorkFront(UUID actorId, UUID workFrontId) {
    boolean allowed =
        jdbc.sql(
                """
                select exists(select 1 from usuario_frente uf join usuario u on u.id = uf.usuario_id
                where uf.usuario_id = ? and uf.frente_trabalho_id = ? and u.ativo)
                """)
            .params(actorId, workFrontId)
            .query(Boolean.class)
            .single();
    if (!allowed) {
      throw new BusinessException(
          FORBIDDEN, "FRONT_FORBIDDEN", "Acesso à frente de trabalho negado.");
    }
  }
}
