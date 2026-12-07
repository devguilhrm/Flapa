package com.asagitech.management.notifications.adapters.out.persistence;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.notifications.application.NotificationQueries;
import com.asagitech.management.platform.api.BusinessException;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcNotificationQueries implements NotificationQueries {
  private final JdbcClient jdbc;
  private final AccessPolicy access;

  public JdbcNotificationQueries(JdbcClient jdbc, AccessPolicy access) {
    this.jdbc = jdbc;
    this.access = access;
  }

  @Override
  public List<Map<String, Object>> list(String subject, int limit, int offset) {
    if (limit < 1 || limit > 100 || offset < 0)
      throw new IllegalArgumentException("Paginação inválida.");
    UUID actor = access.actor(subject);
    return jdbc.sql(
            """
            select n.id,n.ordem_servico_id as "orderId",n.tipo as type,n.criada_em as "createdAt",n.lida_em as "readAt"
            from notificacao n join ordem_servico o on o.id=n.ordem_servico_id
            join usuario_frente uf on uf.frente_trabalho_id=o.frente_trabalho_id and uf.usuario_id=n.destinatario_id
            where n.destinatario_id=? order by n.criada_em desc,n.id limit ? offset ?
            """)
        .params(actor, limit, offset)
        .query()
        .listOfRows();
  }

  @Override
  public void markRead(String subject, UUID id) {
    int updated =
        jdbc.sql(
                """
                update notificacao n set lida_em=coalesce(lida_em,now()) where n.id=? and n.destinatario_id=?
                and exists(select 1 from ordem_servico o join usuario_frente uf on uf.frente_trabalho_id=o.frente_trabalho_id
                where o.id=n.ordem_servico_id and uf.usuario_id=n.destinatario_id)
                """)
            .params(id, access.actor(subject))
            .update();
    if (updated == 0)
      throw new BusinessException(
          BusinessException.Kind.NOT_FOUND,
          "NOTIFICATION_NOT_FOUND",
          "Notificação não encontrada.");
  }
}
