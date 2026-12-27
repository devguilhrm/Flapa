package com.asagitech.management.platform.adapters.out.persistence;

import com.asagitech.management.platform.api.EventOutbox;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
@Profile("!base")
public class JdbcEventOutbox implements EventOutbox {
  private final JdbcClient jdbc;
  private final ObjectMapper json;
  private final java.time.Clock clock;

  public JdbcEventOutbox(JdbcClient jdbc, ObjectMapper json,java.time.Clock clock) {
    this.jdbc = jdbc;
    this.json = json;
    this.clock = clock;
  }

  @Override
  public void append(UUID aggregate, long version, UUID order, UUID actor, String type) {
    append(aggregate, version, actor, type, Map.of("orderId", order));
  }

  @Override
  public void append(
      UUID aggregate, long version, UUID actor, String type, Map<String, Object> facts) {
    UUID event = UUID.randomUUID();
    var content = new LinkedHashMap<>(facts);
    var now=clock.instant();
    content.put("schemaVersion",1);
    content.put("aggregateId",aggregate);
    content.put("occurredAt",now);
    content.put("eventId", event);
    content.put("actorId", actor);
    content.put("type", type);
    content.put("version", version);
    jdbc.sql(
            """
            insert into evento_saida(id,tipo_evento,agregado_id,versao_agregado,conteudo,criado_em)
            values(?,?,?,?,cast(? as jsonb),?)
            """)
        .params(event, type, aggregate, version, json.writeValueAsString(content),java.sql.Timestamp.from(now))
        .update();
  }
}
