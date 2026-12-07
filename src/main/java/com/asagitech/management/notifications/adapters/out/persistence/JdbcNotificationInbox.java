package com.asagitech.management.notifications.adapters.out.persistence;

import com.asagitech.management.notifications.application.*;
import com.asagitech.management.platform.api.TransactionRunner;
import java.util.Objects;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcNotificationInbox implements NotificationInbox {
  private final JdbcClient jdbc;
  private final TransactionRunner transactions;

  public JdbcNotificationInbox(JdbcClient jdbc, TransactionRunner transactions) {
    this.jdbc = jdbc;
    this.transactions = transactions;
  }

  @Override
  public void receive(NotificationEvent event) {
    Objects.requireNonNull(event.eventId());
    Objects.requireNonNull(event.orderId());
    Objects.requireNonNull(event.actorId());
    Objects.requireNonNull(event.type());
    transactions.execute(() -> {
      int inserted =
          jdbc.sql(
                  "insert into evento_processado(consumidor,evento_id) values"
                      + " ('notification-inbox',?) on conflict do nothing")
              .param(event.eventId())
              .update();
      if (inserted == 0) return null;
      jdbc.sql(
              """
              insert into notificacao(id,evento_id,destinatario_id,ordem_servico_id,tipo)
              select gen_random_uuid(),?,candidate.id,?,? from (
                select cast(? as uuid) as id union select criada_por_id from ordem_servico where id=?
                union select n.responsavel_id from nao_conformidade n join resposta_ordem_servico a on a.id=n.resposta_origem_id
                join revisao_ordem_servico r on r.id=a.revisao_id where r.ordem_servico_id=? and n.responsavel_id is not null
              ) candidate join usuario u on u.id=candidate.id and u.ativo
              join usuario_frente uf on uf.usuario_id=u.id join ordem_servico o on o.frente_trabalho_id=uf.frente_trabalho_id and o.id=?
              on conflict(evento_id,destinatario_id) do nothing
              """)
          .params(
              event.eventId(),
              event.orderId(),
              event.type(),
              event.actorId(),
              event.orderId(),
              event.orderId(),
              event.orderId())
          .update();
      return null;
    });
  }
}
