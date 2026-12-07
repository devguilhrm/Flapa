package com.asagitech.management.platform.adapters.out.persistence;

import com.asagitech.management.platform.api.EventOutbox;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
@Profile("!base")
public class JdbcEventOutbox implements EventOutbox {
  private final JdbcClient jdbc;

  public JdbcEventOutbox(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  public void append(UUID aggregate, long version, UUID order, UUID actor, String type) {
    UUID event = UUID.randomUUID();
    jdbc.sql(
            """
            insert into evento_saida(id,tipo_evento,agregado_id,versao_agregado,conteudo,criado_em)
            values(?,?,?,?,jsonb_build_object('eventId',cast(? as text),'orderId',cast(? as text),
                'actorId',cast(? as text),'version',cast(? as bigint),'type',cast(? as text)),now())
            """)
        .params(
            event,
            type,
            aggregate,
            version,
            event.toString(),
            order.toString(),
            actor.toString(),
            version,
            type)
        .update();
  }
}
