package com.asagitech.management.notifications.adapters.out.kafka;

import com.asagitech.management.platform.api.TransactionRunner;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.notifications.enabled", havingValue = "true")
public class NotificationPublisher {
  private record Event(UUID id, UUID aggregateId, String content) {}

  private final JdbcClient jdbc;
  private final TransactionRunner transactions;
  private final KafkaTemplate<String, String> kafka;
  private final String topic;

  public NotificationPublisher(
      JdbcClient jdbc,
      TransactionRunner transactions,
      KafkaTemplate<String, String> kafka,
      @Value("${app.notifications.topic}") String topic) {
    this.jdbc = jdbc;
    this.transactions = transactions;
    this.kafka = kafka;
    this.topic = topic;
  }

  @Scheduled(fixedDelayString = "${app.notifications.interval-ms:5000}")
  public void publishPending() {
    transactions.execute(() -> {
      var events =
          jdbc.sql(
                  """
                  select e.id,e.agregado_id,e.conteudo::text from evento_saida e where e.publicado_em is null
                  and not exists(select 1 from evento_saida earlier where earlier.agregado_id=e.agregado_id
                  and earlier.versao_agregado<e.versao_agregado and earlier.publicado_em is null)
                  order by e.criado_em,e.id limit 20 for update of e skip locked
                  """)
              .query((row, index) ->
                  new Event(
                      row.getObject(1, UUID.class), row.getObject(2, UUID.class), row.getString(3)))
              .list();
      for (var event : events) {
        try {
          kafka
              .send(topic, event.aggregateId().toString(), event.content())
              .get(5, TimeUnit.SECONDS);
          jdbc.sql("update evento_saida set publicado_em=now(),tentativas=tentativas+1 where id=?")
              .param(event.id())
              .update();
        } catch (InterruptedException interrupted) {
          Thread.currentThread().interrupt();
          throw new IllegalStateException("Publicação interrompida.", interrupted);
        } catch (java.util.concurrent.ExecutionException
            | java.util.concurrent.TimeoutException
            | org.springframework.kafka.KafkaException
            | org.apache.kafka.common.KafkaException error) {
          // Preserve the event for the next scheduled attempt; a lost broker ACK may cause replay.
          jdbc.sql("update evento_saida set tentativas=tentativas+1 where id=?")
              .param(event.id())
              .update();
        }
      }
      return null;
    });
  }
}
