package com.asagitech.management;

import static org.junit.jupiter.api.Assertions.*;
import static org.awaitility.Awaitility.await;

import com.asagitech.management.notifications.adapters.out.kafka.NotificationPublisher;
import com.asagitech.management.platform.api.EventOutbox;
import com.asagitech.management.platform.api.TransactionRunner;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import javax.sql.DataSource;
import org.apache.kafka.clients.admin.AdminClient;
import org.apache.kafka.common.TopicPartition;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.kafka.core.*;
import org.springframework.kafka.test.EmbeddedKafkaBroker;
import org.springframework.kafka.test.context.EmbeddedKafka;
import org.springframework.kafka.test.utils.KafkaTestUtils;
import org.springframework.test.context.*;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest(properties={"app.notifications.enabled=true", "app.notifications.interval-ms=600000", "spring.kafka.consumer.auto-offset-reset=earliest"})
@ActiveProfiles("mvp-no-auth")
@EmbeddedKafka(partitions=1,topics={"flapa.notifications.v1","flapa.notifications.v1-dlt"},bootstrapServersProperty="spring.kafka.bootstrap-servers")
@org.springframework.test.annotation.DirtiesContext
class NotificationPipelineIT {
  static final String TOPIC="flapa.notifications.v1";
  static final EmbeddedPostgres DATABASE;
  static {try { DATABASE=EmbeddedPostgres.builder().start(); }catch(Exception e){throw new ExceptionInInitializerError(e);}}
  @DynamicPropertySource static void database(DynamicPropertyRegistry r) {
    r.add("spring.datasource.url",()->DATABASE.getJdbcUrl("postgres","postgres"));
    r.add("spring.datasource.username",()->"postgres"); r.add("spring.datasource.password",()->"");
  }
  @AfterAll static void stop() throws Exception {DATABASE.close();}
  @Autowired JdbcClient jdbc;
  @Autowired DataSource datasource;
  @Autowired EventOutbox outbox;
  @Autowired TransactionRunner transactions;
  @Autowired NotificationPublisher publisher;
  @Autowired KafkaTemplate<String,String> kafka;
  @Autowired EmbeddedKafkaBroker broker;
  @Autowired ObjectMapper json;
  @Autowired com.asagitech.management.serviceorders.application.OrderService orders;
  UUID actor,front,equipment,order;
  @BeforeEach void seed() {
    actor=UUID.randomUUID();front=UUID.randomUUID();equipment=UUID.randomUUID();order=UUID.randomUUID();
    UUID maker=UUID.randomUUID(),category=UUID.randomUUID(),model=UUID.randomUUID();
    jdbc.sql("insert into usuario values (?,?,'Operador Kafka',true)").params(actor,actor.toString()).update();
    jdbc.sql("insert into frente_trabalho values (?,?, 'Frente Kafka')").params(front,front.toString()).update();
    jdbc.sql("insert into usuario_frente values (?,?)").params(actor,front).update();
    jdbc.sql("insert into fabricante values (?,?)").params(maker,maker.toString()).update();
    jdbc.sql("insert into categoria_equipamento values (?,?)").params(category,category.toString()).update();
    jdbc.sql("insert into modelo_equipamento values (?,?,?,'Trator')").params(model,maker,category).update();
    jdbc.sql("insert into equipamento values (?,?,?,true)").params(equipment,model,equipment.toString()).update();
    insertOrder(order);
  }
  void insertOrder(UUID id) {
    jdbc.sql("insert into ordem_servico(id,equipamento_id,frente_trabalho_id,criada_por_id,aberta_em,situacao,versao) values(?,?,?,?,now(),'OPEN',1)").params(id,equipment,front,actor).update();
  }
  void append(long version) {
    outbox.append(order,version,actor,"ServiceOrderOpened",Map.of("orderId",order,"workFrontId",front,"recipientIds",List.of(actor)));
  }
  long count(String table) {
    return jdbc.sql("select count(*) from "+table+" where "+(table.equals("notificacao")?"ordem_servico_id":"agregado_id")+"=?").param(order).query(Long.class).single();
  }
  long pending() {return jdbc.sql("select count(*) from evento_saida where agregado_id=? and publicado_em is null").param(order).query(Long.class).single();}
  String event() {return jdbc.sql("select conteudo::text from evento_saida where agregado_id=? order by versao_agregado limit 1").param(order).query(String.class).single();}
  void delivered(long total) {await().atMost(Duration.ofSeconds(30)).untilAsserted(()->assertEquals(total,count("notificacao")));}

  @Test void businessRollbackDoesNotLeaveAnOrphanEvent() {
    assertThrows(IllegalStateException.class,()->transactions.execute(()->{
      orders.start(actor.toString(),order,1);
      throw new IllegalStateException("Falha antes do commit do negócio");
    }));
    assertEquals("OPEN",jdbc.sql("select situacao from ordem_servico where id=?").param(order).query(String.class).single());
    assertEquals(0,count("evento_saida"));
    orders.start(actor.toString(),order,1);
    assertEquals(1,count("evento_saida"));
  }

  @Test void concurrentRelaysDoNotOvertakeAnUncommittedEarlierVersion() throws Exception {
    transactions.execute(()->{append(1);append(2);return null;});
    var sent=new CountDownLatch(1);var commit=new CountDownLatch(1);
    try(var executor=Executors.newFixedThreadPool(2)) {
      var first=executor.submit(()->transactions.execute(()->{
        publisher.publishPending();sent.countDown();
        try {assertTrue(commit.await(15,TimeUnit.SECONDS));}
        catch(InterruptedException e){Thread.currentThread().interrupt();throw new IllegalStateException(e);}
        return null;
      }));
      try {
        assertTrue(sent.await(15,TimeUnit.SECONDS));
        executor.submit(publisher::publishPending).get(10,TimeUnit.SECONDS);
        assertEquals(2,pending());
        assertEquals(0L,jdbc.sql("select count(*) from notificacao where ordem_servico_id=? and versao_agregado=2").param(order).query(Long.class).single());
      } finally {commit.countDown();}
      first.get(15,TimeUnit.SECONDS);
      assertEquals(1,pending());
      publisher.publishPending();delivered(2);
      assertEquals(List.of(1L,2L),jdbc.sql("select versao_agregado from notificacao where ordem_servico_id=? order by criada_em,id").param(order).query(Long.class).list());
    }
  }

  @Test void brokerUnavailablePreservesBacklogAndRealRecoveryDeliversOnce() throws Exception {
    transactions.execute(()->{append(1);return null;});
    var props=new HashMap<String,Object>(KafkaTestUtils.producerProps("127.0.0.1:1"));
    props.put("request.timeout.ms",200);props.put("delivery.timeout.ms",500);props.put("max.block.ms",500);
    props.put("key.serializer",org.apache.kafka.common.serialization.StringSerializer.class);
    var factory=new DefaultKafkaProducerFactory<String,String>(props);
    try {
      var unavailable=new KafkaTemplate<>(factory);
      new NotificationPublisher(jdbc,transactions,unavailable,TOPIC).publishPending();
    } finally { factory.destroy(); }
    assertEquals(1,pending());assertEquals(0,count("notificacao"));
    assertEquals(1,jdbc.sql("select tentativas from evento_saida where agregado_id=?").param(order).query(Integer.class).single());
    publisher.publishPending();delivered(1);
    kafka.send(TOPIC,order.toString(),event()).get(10,TimeUnit.SECONDS);
    await().during(Duration.ofSeconds(1)).atMost(Duration.ofSeconds(5)).untilAsserted(()->assertEquals(1,count("notificacao")));
    assertEquals(0,pending());
  }

  @Test void rollbackAfterBrokerAckReplaysTheOriginalEventWithoutAnotherNotice() {
    transactions.execute(()->{append(1);return null;});
    assertThrows(IllegalStateException.class,()->transactions.execute(()->{
      publisher.publishPending();throw new IllegalStateException("Queda antes do commit da marcação");
    }));
    delivered(1);assertEquals(1,pending());
    String original=event();publisher.publishPending();
    assertEquals(original,event());assertEquals(0,pending());
    await().during(Duration.ofSeconds(1)).atMost(Duration.ofSeconds(5)).untilAsserted(()->assertEquals(1,count("notificacao")));
  }

  @Test void offsetWaitsForInboxCommit() throws Exception {
    transactions.execute(()->{append(1);return null;});
    try(var connection=datasource.getConnection();var admin=AdminClient.create(Map.of("bootstrap.servers",broker.getBrokersAsString()))) {
      connection.setAutoCommit(false);
      try(var statement=connection.createStatement()){statement.execute("lock table notificacao in share mode");}
      var sent=kafka.send(TOPIC,order.toString(),event()).get(10,TimeUnit.SECONDS).getRecordMetadata();
      await().atMost(Duration.ofSeconds(20)).until(()->jdbc.sql("select exists(select 1 from pg_stat_activity where cardinality(pg_blocking_pids(pid))>0 and query like 'insert into notificacao%')").query(Boolean.class).single());
      var offsets=admin.listConsumerGroupOffsets("flapa-notification-inbox").partitionsToOffsetAndMetadata().get(10,TimeUnit.SECONDS);
      var partition=new TopicPartition(TOPIC,sent.partition());
      assertTrue(!offsets.containsKey(partition)||offsets.get(partition).offset()<=sent.offset());
      assertEquals(0,count("notificacao"));
      connection.commit();delivered(1);
      await().atMost(Duration.ofSeconds(20)).until(()-> {
        var committed=admin.listConsumerGroupOffsets("flapa-notification-inbox").partitionsToOffsetAndMetadata().get(10,TimeUnit.SECONDS).get(partition);
        return committed!=null&&committed.offset()>sent.offset();
      });
    }
  }

  @Test void dltReplayKeepsIdentityAfterTheMissingSourceIsRestored() throws Exception {
    UUID missing=UUID.randomUUID();
    var content=Map.of("eventId",UUID.randomUUID(),"orderId",missing,"actorId",actor,"version",1,"type","ServiceOrderOpened","recipientIds",List.of(actor));
    String payload=json.writeValueAsString(content);
    var props=KafkaTestUtils.consumerProps("dlt-proof-"+actor,"false",broker);
    props.put("key.deserializer",org.apache.kafka.common.serialization.StringDeserializer.class);
    var factory=new DefaultKafkaConsumerFactory<String,String>(props);
    try(var consumer=factory.createConsumer()) {
      broker.consumeFromAnEmbeddedTopic(consumer,TOPIC+"-dlt");
      kafka.send(TOPIC,missing.toString(),payload).get(10,TimeUnit.SECONDS);
      var dead=KafkaTestUtils.getSingleRecord(consumer,TOPIC+"-dlt",Duration.ofSeconds(30));
      assertEquals(payload,dead.value());
      assertEquals(0L,jdbc.sql("select count(*) from evento_processado where evento_id=?").param(content.get("eventId")).query(Long.class).single());
      insertOrder(missing);
      kafka.send(TOPIC,dead.key(),dead.value()).get(10,TimeUnit.SECONDS);
      await().atMost(Duration.ofSeconds(20)).untilAsserted(()->assertEquals(1L,jdbc.sql("select count(*) from notificacao where evento_id=?").param(content.get("eventId")).query(Long.class).single()));
    }
  }
}
