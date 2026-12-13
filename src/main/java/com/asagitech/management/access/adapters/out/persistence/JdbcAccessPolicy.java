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
  private final boolean declaredMode;

  public JdbcAccessPolicy(JdbcClient jdbc, org.springframework.core.env.Environment environment) {
    this.jdbc = jdbc;
    this.declaredMode = environment.matchesProfiles("mvp-no-auth");
  }

  @Override
  public boolean manages(UUID actorId) {
    return (!declaredMode
        || jdbc.sql(
                "select exists(select 1 from usuario_perfil_operacional where usuario_id=? and"
                    + " perfil='administrador')")
            .param(actorId)
            .query(Boolean.class)
            .single());
  }

  @Override
  public java.util.List<UUID> managersOf(UUID workFrontId) {
    return jdbc.sql(
            """
            select u.id from usuario u
            join usuario_perfil_operacional p on p.usuario_id=u.id
            join usuario_frente f on f.usuario_id=u.id
            where u.ativo and p.perfil='administrador' and f.frente_trabalho_id=?
            order by u.id
            """)
        .param(workFrontId)
        .query(UUID.class)
        .list();
  }

  @Override
  public void requireManager(UUID actorId) {
    if (!manages(actorId))
      throw new BusinessException(
          FORBIDDEN, "MANAGER_REQUIRED", "Esta operação exige o perfil operacional de gestor.");
  }

  @Override
  public void requireOwnership(UUID actorId, UUID ownerId) {
    if (!manages(actorId) && !actorId.equals(ownerId))
      throw new BusinessException(
          FORBIDDEN, "OWNER_FORBIDDEN", "O registro pertence a outro responsável.");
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
