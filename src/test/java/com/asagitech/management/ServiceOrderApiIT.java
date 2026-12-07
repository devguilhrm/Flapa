package com.asagitech.management;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.util.UUID;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
    properties = {
      "spring.security.oauth2.resourceserver.jwt.jwk-set-uri=http://localhost:1/test-keys",
      "app.notifications.enabled=true",
      "app.notifications.interval-ms=600000",
      "spring.kafka.consumer.auto-offset-reset=earliest"
    })
@org.springframework.kafka.test.context.EmbeddedKafka(
    partitions = 1,
    topics = {"flapa.notifications.v1", "flapa.notifications.v1-dlt"},
    bootstrapServersProperty = "spring.kafka.bootstrap-servers")
@org.springframework.test.annotation.DirtiesContext
@AutoConfigureMockMvc
class ServiceOrderApiIT {
  static final EmbeddedPostgres POSTGRES;

  static {
    try {
      POSTGRES = EmbeddedPostgres.builder().start();
    } catch (IOException error) {
      throw new ExceptionInInitializerError(error);
    }
  }

  @DynamicPropertySource
  static void database(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", () -> POSTGRES.getJdbcUrl("postgres", "postgres"));
    registry.add("spring.datasource.username", () -> "postgres");
    registry.add("spring.datasource.password", () -> "");
  }

  @Autowired MockMvc http;
  @Autowired JdbcClient jdbc;

  @Autowired
  com.asagitech.management.notifications.adapters.out.kafka.NotificationPublisher publisher;

  @Autowired org.springframework.kafka.core.KafkaTemplate<String, String> kafka;
  UUID actor, otherActor, front, otherFront, equipment;

  @BeforeEach
  void seed() {
    jdbc.sql(
            "truncate usuario, frente_trabalho, fabricante, categoria_equipamento, evento_saida,"
                + " evento_processado, componente, tipo_defeito cascade")
        .update();
    actor = UUID.randomUUID();
    otherActor = UUID.randomUUID();
    front = UUID.randomUUID();
    otherFront = UUID.randomUUID();
    equipment = UUID.randomUUID();
    UUID maker = UUID.randomUUID(), category = UUID.randomUUID(), model = UUID.randomUUID();
    jdbc.sql(
            "insert into usuario values (?, 'technician', 'Técnico', true), (?, 'other', 'Outro',"
                + " true)")
        .params(actor, otherActor)
        .update();
    jdbc.sql("insert into frente_trabalho values (?, 'N', 'Norte'), (?, 'S', 'Sul')")
        .params(front, otherFront)
        .update();
    jdbc.sql("insert into usuario_frente values (?, ?), (?, ?)")
        .params(actor, front, otherActor, otherFront)
        .update();
    jdbc.sql("insert into fabricante values (?, 'Fabricante')").param(maker).update();
    jdbc.sql("insert into categoria_equipamento values (?, 'Máquina')").param(category).update();
    jdbc.sql("insert into modelo_equipamento values (?, ?, ?, 'Modelo')")
        .params(model, maker, category)
        .update();
    jdbc.sql("insert into equipamento values (?, ?, 'FL-001', true)")
        .params(equipment, model)
        .update();
    jdbc.sql("insert into lotacao_equipamento values (?, ?, ?, now(), null)")
        .params(UUID.randomUUID(), equipment, front)
        .update();
  }

  @Test
  void syncPersistsRejectionAndRefusesDependencyThatWasNotApplied() throws Exception {
    UUID device = UUID.randomUUID(), operation = UUID.randomUUID();
    var writer =
        jwt()
            .jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_orders:write"));
    http.perform(
            post("/api/v1/sync/devices")
                .with(writer)
                .contentType("application/json")
                .content("{\"id\":\"" + device + "\",\"description\":\"Tablet\"}"))
        .andExpect(status().isOk());
    String rejected =
        "{\"deviceId\":\""
            + device
            + "\",\"operationId\":\""
            + operation
            + "\",\"type\":\"OPEN_ORDER\",\"payload\":{\"id\":\""
            + UUID.randomUUID()
            + "\",\"equipmentId\":\""
            + UUID.randomUUID()
            + "\"}}";
    for (int retry = 0; retry < 2; retry++)
      http.perform(
              post("/api/v1/sync/operations")
                  .with(writer)
                  .contentType("application/json")
                  .content(rejected))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.state").value("REJECTED"));
    String dependent =
        "{\"deviceId\":\""
            + device
            + "\",\"operationId\":\""
            + UUID.randomUUID()
            + "\",\"dependsOn\":\""
            + operation
            + "\",\"type\":\"OPEN_ORDER\",\"payload\":{\"id\":\""
            + UUID.randomUUID()
            + "\",\"equipmentId\":\""
            + equipment
            + "\"}}";
    http.perform(
            post("/api/v1/sync/operations")
                .with(writer)
                .contentType("application/json")
                .content(dependent))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("DEPENDENCY_PENDING"));
    assertEquals(
        1L, jdbc.sql("select count(*) from operacao_sincronizacao").query(Long.class).single());
    assertEquals(0L, jdbc.sql("select count(*) from ordem_servico").query(Long.class).single());
  }

  @Test
  void failedBrokerDeliveryPreservesDurableOutboxForRetry() throws Exception {
    create(UUID.randomUUID());
    @SuppressWarnings("unchecked")
    org.springframework.kafka.core.KafkaTemplate<String, String> unavailable =
        org.mockito.Mockito.mock(org.springframework.kafka.core.KafkaTemplate.class);
    org.mockito.Mockito.when(
            unavailable.send(
                org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.anyString()))
        .thenReturn(
            java.util.concurrent.CompletableFuture.failedFuture(
                new IllegalStateException("Broker indisponível")));
    new com.asagitech.management.notifications.adapters.out.kafka.NotificationPublisher(
            jdbc, transactions, unavailable, "flapa.notifications.v1")
        .publishPending();
    assertEquals(
        1L,
        jdbc.sql("select count(*) from evento_saida where publicado_em is null and tentativas=1")
            .query(Long.class)
            .single());
    assertEquals(1L, jdbc.sql("select count(*) from ordem_servico").query(Long.class).single());
  }

  @Autowired com.asagitech.management.platform.api.TransactionRunner transactions;

  @Test
  void equipmentCreationValidatesFleetAndFrontWithoutPartialAllocation() throws Exception {
    UUID model =
        jdbc.sql("select modelo_id from equipamento where id=?")
            .param(equipment)
            .query(UUID.class)
            .single();
    var admin =
        jwt()
            .jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write"));
    String body =
        "{\"id\":\""
            + UUID.randomUUID()
            + "\",\"modelId\":\""
            + model
            + "\",\"workFrontId\":\""
            + front
            + "\",\"fleetNumber\":\"fl-001\"}";
    http.perform(
            post("/api/v1/catalog/equipment")
                .with(admin)
                .contentType("application/json")
                .content(body))
        .andExpect(status().isConflict());
    http.perform(
            post("/api/v1/catalog/equipment")
                .with(admin)
                .contentType("application/json")
                .content(body.replace("fl-001", " ")))
        .andExpect(status().isUnprocessableContent());
    http.perform(
            post("/api/v1/catalog/equipment")
                .with(admin)
                .contentType("application/json")
                .content(
                    body.replace(front.toString(), otherFront.toString())
                        .replace("fl-001", "FL-NEW")))
        .andExpect(status().isForbidden());
    http.perform(
            post("/api/v1/catalog/equipment")
                .with(admin)
                .contentType("application/json")
                .content(body.replace("\"" + model + "\"", "null")))
        .andExpect(status().isUnprocessableContent());
    assertEquals(1L, jdbc.sql("select count(*) from equipamento").query(Long.class).single());
    assertEquals(
        1L, jdbc.sql("select count(*) from lotacao_equipamento").query(Long.class).single());
    http.perform(
            post("/api/v1/catalog/equipment")
                .with(admin)
                .contentType("application/json")
                .content(body.replace("fl-001", " fl-new ")))
        .andExpect(status().isOk());
    assertEquals(
        1L,
        jdbc.sql("select count(*) from equipamento where frota='FL-NEW'")
            .query(Long.class)
            .single());
  }

  @Test
  void inactiveUserCannotWriteClassificationCatalog() throws Exception {
    jdbc.sql("update usuario set ativo=false where id=?").param(actor).update();
    http.perform(
            post("/api/v1/catalog/components")
                .with(
                    jwt()
                        .jwt(t -> t.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write")))
                .contentType("application/json")
                .content("{\"id\":\"" + UUID.randomUUID() + "\",\"name\":\"Freio\"}"))
        .andExpect(status().isForbidden());
    assertEquals(0L, jdbc.sql("select count(*) from componente").query(Long.class).single());
  }

  @Test
  void concurrentEquipmentEditsCannotOverwriteEachOther() throws Exception {
    UUID model =
        jdbc.sql("select modelo_id from equipamento where id=?")
            .param(equipment)
            .query(UUID.class)
            .single();
    var gate = new java.util.concurrent.CountDownLatch(1);
    try (var workers = java.util.concurrent.Executors.newFixedThreadPool(2)) {
      java.util.concurrent.Callable<Integer> edit =
          () -> {
            gate.await();
            return http.perform(
                    post("/api/v1/catalog/equipment/" + equipment + "/edit")
                        .with(
                            jwt()
                                .jwt(t -> t.subject("technician"))
                                .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write")))
                        .contentType("application/json")
                        .content(
                            "{\"expectedVersion\":1,\"modelId\":\""
                                + model
                                + "\",\"fleetNumber\":\""
                                + UUID.randomUUID()
                                + "\"}"))
                .andReturn()
                .getResponse()
                .getStatus();
          };
      var first = workers.submit(edit);
      var second = workers.submit(edit);
      gate.countDown();
      assertEquals(
          java.util.List.of(200, 409),
          java.util.stream.Stream.of(
                  first.get(10, java.util.concurrent.TimeUnit.SECONDS),
                  second.get(10, java.util.concurrent.TimeUnit.SECONDS))
              .sorted()
              .toList());
    }
    assertEquals(
        1L, jdbc.sql("select count(*) from historico_equipamento").query(Long.class).single());
  }

  @Test
  void publishesNextChecklistVersionAndReplaysIdenticalPublication() throws Exception {
    UUID category = jdbc.sql("select id from categoria_equipamento").query(UUID.class).single();
    UUID model = UUID.randomUUID(), first = UUID.randomUUID(), second = UUID.randomUUID();
    UUID oldOrder = UUID.randomUUID(), oldRevision = UUID.randomUUID();
    var admin =
        jwt()
            .jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write"));
    for (UUID version : java.util.List.of(first, second)) {
      var command =
          new com.asagitech.management.checklists.application.ChecklistPublication.Checklist(
              model,
              version,
              category,
              "Pré-uso",
              java.util.List.of(
                  new com.asagitech.management.checklists.application.ChecklistPublication
                      .ChecklistGroup(
                      UUID.randomUUID(),
                      "Segurança",
                      java.util.List.of(
                          new com.asagitech.management.checklists.application.ChecklistPublication
                              .ChecklistItem(
                              UUID.randomUUID(),
                              "FREIO",
                              "Verificar freio",
                              true,
                              false,
                              true,
                              true)))));
      String payload = json.writeValueAsString(command);
      for (int retry = 0; retry < 2; retry++)
        http.perform(
                post("/api/v1/catalog/checklists")
                    .with(admin)
                    .contentType("application/json")
                    .content(payload))
            .andExpect(status().isOk());
      if (version.equals(first)) {
        create(oldOrder);
        http.perform(
                post("/api/v1/service-orders/" + oldOrder + "/revisions")
                    .with(
                        jwt()
                            .jwt(t -> t.subject("technician"))
                            .authorities(new SimpleGrantedAuthority("SCOPE_orders:write")))
                    .contentType("application/json")
                    .content(
                        "{\"id\":\""
                            + oldRevision
                            + "\",\"checklistVersionId\":\""
                            + first
                            + "\"}"))
            .andExpect(status().isOk());
      }
      http.perform(
              post("/api/v1/catalog/checklists")
                  .with(admin)
                  .contentType("application/json")
                  .content(payload.replace("Verificar freio", "Outra pergunta")))
          .andExpect(status().isConflict());
    }
    assertEquals(
        first,
        jdbc.sql("select versao_checklist_id from revisao_ordem_servico where id=?")
            .param(oldRevision)
            .query(UUID.class)
            .single());
    http.perform(
            get("/api/v1/service-orders/revisions/" + oldRevision + "/content")
                .with(
                    jwt()
                        .jwt(t -> t.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isOk())
        .andExpect(content().string(org.hamcrest.Matchers.containsString("Verificar freio")));
    assertEquals(
        "ARCHIVED",
        jdbc.sql("select situacao from versao_checklist where id=?")
            .param(first)
            .query(String.class)
            .single());
    assertEquals(
        "PUBLISHED",
        jdbc.sql("select situacao from versao_checklist where id=?")
            .param(second)
            .query(String.class)
            .single());
    assertEquals(
        2,
        jdbc.sql("select numero from versao_checklist where id=?")
            .param(second)
            .query(Integer.class)
            .single());
    assertThrows(
        org.springframework.dao.DataAccessException.class,
        () -> jdbc.sql("update item_checklist set descricao='alterada'").update());
  }

  @Test
  void editsEquipmentAtomicallyAndReplaysTheSameVersion() throws Exception {
    UUID model =
        jdbc.sql("select modelo_id from equipamento where id=?")
            .param(equipment)
            .query(UUID.class)
            .single();
    var admin =
        jwt()
            .jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write"));
    String payload =
        "{\"expectedVersion\":1,\"modelId\":\"" + model + "\",\"fleetNumber\":\" fl-002 \"}";
    for (int retry = 0; retry < 2; retry++)
      http.perform(
              post("/api/v1/catalog/equipment/" + equipment + "/edit")
                  .with(admin)
                  .contentType("application/json")
                  .content(payload))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.fleetNumber").value("FL-002"))
          .andExpect(jsonPath("$.version").value(2));
    http.perform(
            post("/api/v1/catalog/equipment/" + equipment + "/edit")
                .with(admin)
                .contentType("application/json")
                .content(payload.replace("fl-002", "fl-003")))
        .andExpect(status().isConflict());
    http.perform(
            post("/api/v1/catalog/equipment/" + equipment + "/edit")
                .with(admin)
                .contentType("application/json")
                .content(
                    payload
                        .replace("\"expectedVersion\":1", "\"expectedVersion\":2")
                        .replace(model.toString(), UUID.randomUUID().toString())))
        .andExpect(status().isConflict());
    assertEquals(
        1L, jdbc.sql("select count(*) from historico_equipamento").query(Long.class).single());
  }

  @Test
  void transfersEquipmentWithoutRewritingInspectionAndDeactivatesIt() throws Exception {
    UUID order = UUID.randomUUID();
    create(order);
    var admin =
        jwt()
            .jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write"));
    http.perform(
            post("/api/v1/catalog/equipment/" + equipment + "/transfer")
                .with(admin)
                .contentType("application/json")
                .content("{\"expectedVersion\":1,\"workFrontId\":\"" + otherFront + "\"}"))
        .andExpect(status().isForbidden());
    jdbc.sql("insert into usuario_frente values(?,?)").params(actor, otherFront).update();
    http.perform(
            post("/api/v1/catalog/equipment/" + equipment + "/transfer")
                .with(admin)
                .contentType("application/json")
                .content("{\"expectedVersion\":1,\"workFrontId\":\"" + otherFront + "\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(2));
    assertEquals(
        front,
        jdbc.sql("select frente_trabalho_id from ordem_servico where id=?")
            .param(order)
            .query(UUID.class)
            .single());
    assertEquals(
        2L,
        jdbc.sql("select count(*) from lotacao_equipamento where equipamento_id=?")
            .param(equipment)
            .query(Long.class)
            .single());
    http.perform(
            post("/api/v1/catalog/equipment/" + equipment + "/deactivate")
                .with(admin)
                .contentType("application/json")
                .content("{\"expectedVersion\":2,\"reason\":\"Baixa patrimonial\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.active").value(false));
    http.perform(
            post("/api/v1/service-orders")
                .with(
                    jwt()
                        .jwt(t -> t.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:write")))
                .contentType("application/json")
                .content(
                    "{\"id\":\"" + UUID.randomUUID() + "\",\"equipmentId\":\"" + equipment + "\"}"))
        .andExpect(status().isNotFound());
    assertEquals(
        2L, jdbc.sql("select count(*) from historico_equipamento").query(Long.class).single());
  }

  @Test
  void equipmentDetailRequiresCurrentFront() throws Exception {
    http.perform(
            get("/api/v1/catalog/equipment/" + equipment)
                .with(
                    jwt()
                        .jwt(t -> t.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.fleetNumber").value("FL-001"));
    http.perform(
            get("/api/v1/catalog/equipment/" + equipment)
                .with(
                    jwt()
                        .jwt(t -> t.subject("other"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isForbidden());
  }

  @Test
  void persistsOrderAndDeduplicatesRepeatedCreation() throws Exception {
    UUID id = UUID.randomUUID();
    create(id);
    create(id);
    assertEquals(1L, jdbc.sql("select count(*) from ordem_servico").query(Long.class).single());
    assertEquals(1L, jdbc.sql("select count(*) from evento_saida").query(Long.class).single());
    http.perform(
            get("/api/v1/service-orders/" + id)
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(1));
  }

  @Test
  void deniesAccessFromAnotherWorkFront() throws Exception {
    UUID id = UUID.randomUUID();
    create(id);
    http.perform(
            get("/api/v1/service-orders/" + id)
                .with(
                    jwt()
                        .jwt(token -> token.subject("other"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isForbidden());
  }

  @Test
  void cancelsAtomicallyAndRejectsStaleVersion() throws Exception {
    UUID id = UUID.randomUUID();
    create(id);
    var body = "{\"expectedVersion\":1,\"reason\":\"Equipamento indisponível\"}";
    http.perform(
            post("/api/v1/service-orders/" + id + "/cancel")
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:write")))
                .contentType("application/json")
                .content(body))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("CANCELLED"))
        .andExpect(jsonPath("$.version").value(2));
    http.perform(
            post("/api/v1/service-orders/" + id + "/cancel")
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:write")))
                .contentType("application/json")
                .content(body))
        .andExpect(status().isConflict());
    assertEquals(2L, jdbc.sql("select count(*) from auditoria").query(Long.class).single());
    assertEquals(2L, jdbc.sql("select count(*) from evento_saida").query(Long.class).single());
  }

  private void create(UUID id) throws Exception {
    http.perform(
            post("/api/v1/service-orders")
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:write")))
                .contentType("application/json")
                .content("{\"id\":\"" + id + "\",\"equipmentId\":\"" + equipment + "\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(id.toString()));
  }

  @Test
  void savesRevisionAnswersAndRejectsWrongChecklistItem() throws Exception {
    UUID id = UUID.randomUUID();
    create(id);
    UUID template = UUID.randomUUID(),
        version = UUID.randomUUID(),
        group = UUID.randomUUID(),
        item = UUID.randomUUID();
    UUID category =
        jdbc.sql("select id from categoria_equipamento limit 1").query(UUID.class).single();
    jdbc.sql("insert into modelo_checklist values (?, 'Pré-uso', ?)")
        .params(template, category)
        .update();
    jdbc.sql("insert into versao_checklist values (?, ?, 1, 'DRAFT')")
        .params(version, template)
        .update();
    jdbc.sql("insert into grupo_checklist values (?, ?, 'Segurança', 1)")
        .params(group, version)
        .update();
    jdbc.sql(
            "insert into item_checklist values (?, ?, 'CINTO', 'Cinto seguro', 1, true, false,"
                + " true, true)")
        .params(item, group)
        .update();
    jdbc.sql("update versao_checklist set situacao='PUBLISHED' where id=?").param(version).update();
    UUID revision = UUID.randomUUID();
    var writer =
        jwt()
            .jwt(token -> token.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_orders:write"));
    http.perform(
            post("/api/v1/service-orders/" + id + "/revisions")
                .with(writer)
                .contentType("application/json")
                .content(
                    "{\"id\":\"" + revision + "\",\"checklistVersionId\":\"" + version + "\"}"))
        .andExpect(status().isOk());
    String answer =
        "{\"expectedVersion\":1,\"responses\":[{\"itemId\":\""
            + item
            + "\",\"condition\":\"CONFORMING\",\"observation\":\"\"}]}";
    http.perform(
            post("/api/v1/service-orders/revisions/" + revision + "/answers")
                .with(writer)
                .contentType("application/json")
                .content(answer))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(2));
    http.perform(
            post("/api/v1/service-orders/revisions/" + revision + "/answers")
                .with(writer)
                .contentType("application/json")
                .content(answer))
        .andExpect(status().isConflict());
    String invalid =
        answer
            .replace(item.toString(), UUID.randomUUID().toString())
            .replace("\"expectedVersion\":1", "\"expectedVersion\":2");
    http.perform(
            post("/api/v1/service-orders/revisions/" + revision + "/answers")
                .with(writer)
                .contentType("application/json")
                .content(invalid))
        .andExpect(status().isUnprocessableContent());
    assertEquals(
        1L, jdbc.sql("select count(*) from resposta_ordem_servico").query(Long.class).single());
    String mixed =
        "{\"expectedVersion\":2,\"responses\":["
            + "{\"itemId\":\""
            + item
            + "\",\"condition\":\"NONCONFORMING\",\"observation\":\"alteração\"},"
            + "{\"itemId\":\""
            + new UUID(0, 99)
            + "\",\"condition\":\"CONFORMING\",\"observation\":\"\"}]}";
    http.perform(
            post("/api/v1/service-orders/revisions/" + revision + "/answers")
                .with(writer)
                .contentType("application/json")
                .content(mixed))
        .andExpect(status().isUnprocessableContent());
    assertEquals(
        "CONFORMING",
        jdbc.sql("select condicao from resposta_ordem_servico where revisao_id=?")
            .param(revision)
            .query(String.class)
            .single());
    http.perform(
            post("/api/v1/service-orders/revisions/" + revision + "/seal")
                .with(writer)
                .contentType("application/json")
                .content("{\"expectedVersion\":2,\"findings\":[]}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("SEALED"));
    String hash =
        jdbc.sql("select sha256 from revisao_ordem_servico where id=?")
            .param(revision)
            .query(String.class)
            .single();
    http.perform(
            post("/api/v1/service-orders/revisions/" + revision + "/seal")
                .with(writer)
                .contentType("application/json")
                .content("{\"expectedVersion\":2,\"findings\":[]}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.hash").value(hash));
    http.perform(
            post("/api/v1/service-orders/revisions/" + revision + "/confirmations")
                .with(writer)
                .contentType("application/json")
                .content("{\"hash\":\"" + hash + "\",\"intention\":\"Confirmo o conteúdo\"}"))
        .andExpect(status().isOk());
    UUID reservation = UUID.randomUUID();
    http.perform(
            post("/api/v1/schedule")
                .with(writer)
                .contentType("application/json")
                .content(
                    "{\"id\":\""
                        + reservation
                        + "\",\"equipmentId\":\""
                        + equipment
                        + "\",\"responsibleId\":\""
                        + actor
                        + "\",\"startsAt\":\"2026-12-10T10:00:00Z\",\"endsAt\":\"2026-12-10T11:00:00Z\"}"))
        .andExpect(status().isOk());
    http.perform(
            post("/api/v1/schedule/" + reservation + "/fulfill")
                .with(writer)
                .contentType("application/json")
                .content("{\"expectedVersion\":1,\"orderId\":\"" + id + "\"}"))
        .andExpect(status().isOk());
    assertEquals(
        id,
        jdbc.sql("select ordem_servico_id from agendamento_ordem_servico where id=?")
            .param(reservation)
            .query(UUID.class)
            .single());
    String reportJson =
        http.perform(post("/api/v1/reports/revisions/" + revision).with(writer))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    UUID reportId =
        jdbc.sql("select id from relatorio_ordem_servico where revisao_id=?")
            .param(revision)
            .query(UUID.class)
            .single();
    var reader =
        jwt()
            .jwt(token -> token.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"));
    byte[] pdf =
        http.perform(get("/api/v1/reports/" + reportId + "/file").with(reader))
            .andExpect(status().isOk())
            .andExpect(content().contentType("application/pdf"))
            .andReturn()
            .getResponse()
            .getContentAsByteArray();
    try (var document = org.apache.pdfbox.Loader.loadPDF(pdf)) {
      String text = new org.apache.pdfbox.text.PDFTextStripper().getText(document);
      assertTrue(text.contains("Cinto seguro"));
      assertTrue(text.contains(hash));
    }
    http.perform(post("/api/v1/reports/revisions/" + revision).with(writer))
        .andExpect(content().json(reportJson));
    UUID corrected = UUID.randomUUID();
    http.perform(
            post("/api/v1/service-orders/revisions/" + revision + "/rectifications")
                .with(writer)
                .contentType("application/json")
                .content("{\"id\":\"" + corrected + "\",\"reason\":\"Ajuste documental\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("DRAFT"));
    assertArrayEquals(
        pdf,
        http.perform(get("/api/v1/reports/" + reportId + "/file").with(reader))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsByteArray());
    assertEquals(
        hash,
        jdbc.sql("select sha256 from revisao_ordem_servico where id=?")
            .param(revision)
            .query(String.class)
            .single());
    http.perform(
            get("/api/v1/reports/" + reportId + "/file")
                .with(
                    jwt()
                        .jwt(token -> token.subject("other"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isForbidden());
    assertThrows(
        org.springframework.dao.DataAccessException.class,
        () ->
            jdbc.sql("update resposta_ordem_servico set observacao='alterada' where revisao_id=?")
                .param(revision)
                .update());
    assertThrows(
        org.springframework.dao.DataAccessException.class,
        () ->
            jdbc.sql("update item_checklist set descricao='alterada' where id=?")
                .param(item)
                .update());
  }

  @AfterAll
  static void closeDatabase() throws IOException {
    POSTGRES.close();
  }

  @Test
  void syncReturnsDurableReceiptAfterLostAcknowledgement() throws Exception {
    UUID device = UUID.randomUUID(), operation = UUID.randomUUID(), order = UUID.randomUUID();
    var writer =
        jwt()
            .jwt(token -> token.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_orders:write"));
    http.perform(
            post("/api/v1/sync/devices")
                .with(writer)
                .contentType("application/json")
                .content("{\"id\":\"" + device + "\",\"description\":\"Tablet\"}"))
        .andExpect(status().isOk());
    String command =
        "{\"deviceId\":\""
            + device
            + "\",\"operationId\":\""
            + operation
            + "\",\"type\":\"OPEN_ORDER\",\"payload\":{\"id\":\""
            + order
            + "\",\"equipmentId\":\""
            + equipment
            + "\"}}";
    String first =
        http.perform(
                post("/api/v1/sync/operations")
                    .with(writer)
                    .contentType("application/json")
                    .content(command))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.state").value("APPLIED"))
            .andReturn()
            .getResponse()
            .getContentAsString();
    String replay =
        http.perform(
                post("/api/v1/sync/operations")
                    .with(writer)
                    .contentType("application/json")
                    .content(command))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    assertEquals(first, replay);
    String preservedPayload =
        jdbc.sql("select conteudo from operacao_sincronizacao where dispositivo_id=? and id=?")
            .params(device, operation)
            .query(String.class)
            .single();
    assertEquals(order.toString(), json.readTree(preservedPayload).get("id").asText());
    assertThrows(
        org.springframework.dao.DataAccessException.class,
        () ->
            jdbc.sql(
                    "update operacao_sincronizacao set resultado='alterado' where dispositivo_id=?"
                        + " and id=?")
                .params(device, operation)
                .update());
    assertEquals(1L, jdbc.sql("select count(*) from ordem_servico").query(Long.class).single());
    http.perform(
            post("/api/v1/sync/operations")
                .with(writer)
                .contentType("application/json")
                .content(command.replace(order.toString(), UUID.randomUUID().toString())))
        .andExpect(status().isConflict());
  }

  @Test
  void kafkaDeliversOnceWhenTheSameEventIsReplayed() throws Exception {
    create(UUID.randomUUID());
    publisher.publishPending();
    org.awaitility.Awaitility.await()
        .atMost(java.time.Duration.ofSeconds(30))
        .untilAsserted(
            () ->
                assertEquals(
                    1L, jdbc.sql("select count(*) from notificacao").query(Long.class).single()));
    String event =
        jdbc.sql("select conteudo::text from evento_saida limit 1").query(String.class).single();
    kafka.send("flapa.notifications.v1", "replay", event).get();
    org.awaitility.Awaitility.await()
        .during(java.time.Duration.ofSeconds(1))
        .atMost(java.time.Duration.ofSeconds(5))
        .untilAsserted(
            () ->
                assertEquals(
                    1L, jdbc.sql("select count(*) from notificacao").query(Long.class).single()));
    http.perform(
            get("/api/v1/notifications")
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1));
  }

  @Test
  void emptyDashboardDoesNotInventRatiosOrReliability() throws Exception {
    http.perform(
            get("/api/v1/indicators")
                .param("workFrontId", front.toString())
                .param("from", java.time.Instant.now().minusSeconds(86400).toString())
                .param("to", java.time.Instant.now().plusSeconds(86400).toString())
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.completedOrders").value(0))
        .andExpect(jsonPath("$.conformityRatio").isEmpty())
        .andExpect(jsonPath("$.reliability.status").value("UNAVAILABLE"));
  }

  @Test
  void requiresAnotherVerifierAndPreservesRejectedCycles() throws Exception {
    UUID order = UUID.randomUUID();
    create(order);
    UUID revision = UUID.randomUUID(),
        template = UUID.randomUUID(),
        version = UUID.randomUUID(),
        group = UUID.randomUUID(),
        item = UUID.randomUUID();
    UUID component = UUID.randomUUID(), defect = UUID.randomUUID(), finding = UUID.randomUUID();
    UUID category =
        jdbc.sql("select id from categoria_equipamento limit 1").query(UUID.class).single();
    jdbc.sql("insert into modelo_checklist values (?,'Rotina',?)")
        .params(template, category)
        .update();
    jdbc.sql("insert into versao_checklist values (?,?,1,'DRAFT')")
        .params(version, template)
        .update();
    jdbc.sql("insert into grupo_checklist values (?,?,'Grupo',1)").params(group, version).update();
    jdbc.sql(
            "insert into item_checklist values (?,?,'FREIO','Freio"
                + " funcionando',1,true,false,true,true)")
        .params(item, group)
        .update();
    jdbc.sql("update versao_checklist set situacao='PUBLISHED' where id=?").param(version).update();
    jdbc.sql("insert into componente values (?,'Freio')").param(component).update();
    jdbc.sql("insert into tipo_defeito values (?,'Vazamento')").param(defect).update();
    var writer =
        jwt()
            .jwt(token -> token.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_orders:write"));
    http.perform(
            post("/api/v1/service-orders/" + order + "/revisions")
                .with(writer)
                .contentType("application/json")
                .content(
                    "{\"id\":\"" + revision + "\",\"checklistVersionId\":\"" + version + "\"}"))
        .andExpect(status().isOk());
    http.perform(
            post("/api/v1/service-orders/revisions/" + revision + "/answers")
                .with(writer)
                .contentType("application/json")
                .content(
                    "{\"expectedVersion\":1,\"responses\":[{\"itemId\":\""
                        + item
                        + "\",\"condition\":\"NONCONFORMING\",\"observation\":\"Vazamento"
                        + " observado\"}]}"))
        .andExpect(status().isOk());
    var pixels = new java.awt.image.BufferedImage(2, 2, java.awt.image.BufferedImage.TYPE_INT_RGB);
    var image = new java.io.ByteArrayOutputStream();
    javax.imageio.ImageIO.write(pixels, "png", image);
    UUID evidence = UUID.randomUUID();
    http.perform(
            multipart(
                    "/api/v1/service-orders/revisions/" + revision + "/items/" + item + "/evidence")
                .file(
                    new org.springframework.mock.web.MockMultipartFile(
                        "file", "brake.png", "image/png", image.toByteArray()))
                .param("id", evidence.toString())
                .param("expectedVersion", "2")
                .with(writer))
        .andExpect(status().isOk());
    http.perform(
            multipart(
                    "/api/v1/service-orders/revisions/" + revision + "/items/" + item + "/evidence")
                .file(
                    new org.springframework.mock.web.MockMultipartFile(
                        "file", "brake.png", "image/png", image.toByteArray()))
                .param("id", evidence.toString())
                .param("expectedVersion", "2")
                .with(writer))
        .andExpect(status().isOk());
    var photoReader =
        jwt()
            .jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"));
    assertArrayEquals(
        image.toByteArray(),
        http.perform(get("/api/v1/service-orders/evidence/" + evidence).with(photoReader))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsByteArray());
    http.perform(
            get("/api/v1/service-orders/evidence/" + evidence)
                .with(
                    jwt()
                        .jwt(t -> t.subject("other"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isForbidden());
    http.perform(
            multipart(
                    "/api/v1/service-orders/revisions/"
                        + revision
                        + "/items/"
                        + UUID.randomUUID()
                        + "/evidence")
                .file(
                    new org.springframework.mock.web.MockMultipartFile(
                        "file", "brake.png", "image/png", image.toByteArray()))
                .param("id", evidence.toString())
                .param("expectedVersion", "3")
                .with(writer))
        .andExpect(status().isConflict());
    String findings =
        "[{\"id\":\""
            + finding
            + "\",\"itemId\":\""
            + item
            + "\",\"componentId\":\""
            + component
            + "\",\"defectTypeId\":\""
            + defect
            + "\",\"severity\":\"HIGH\",\"description\":\"Vazamento\"}]";
    String invalidFindings =
        findings.substring(0, findings.length() - 1)
            + ","
            + "{\"id\":\"ffffffff-ffff-ffff-ffff-ffffffffffff\",\"itemId\":\""
            + item
            + "\",\"componentId\":\"00000000-0000-0000-0000-000000000000\",\"defectTypeId\":\""
            + defect
            + "\",\"severity\":\"HIGH\",\"description\":\"Inválida\"}]";
    http.perform(
            post("/api/v1/service-orders/revisions/" + revision + "/seal")
                .with(writer)
                .contentType("application/json")
                .content("{\"expectedVersion\":3,\"findings\":" + invalidFindings + "}"))
        .andExpect(status().isConflict());
    assertEquals(0L, jdbc.sql("select count(*) from nao_conformidade").query(Long.class).single());
    assertEquals(1L, jdbc.sql("select count(*) from evento_saida").query(Long.class).single());
    assertEquals(
        0L, jdbc.sql("select count(*) from historico_nao_conformidade").query(Long.class).single());
    assertEquals(
        "DRAFT",
        jdbc.sql("select situacao from revisao_ordem_servico where id=?")
            .param(revision)
            .query(String.class)
            .single());
    http.perform(
            post("/api/v1/service-orders/revisions/" + revision + "/seal")
                .with(writer)
                .contentType("application/json")
                .content("{\"expectedVersion\":3,\"findings\":" + findings + "}"))
        .andExpect(status().isOk());
    UUID corrected = UUID.randomUUID();
    http.perform(
            post("/api/v1/service-orders/revisions/" + revision + "/rectifications")
                .with(writer)
                .contentType("application/json")
                .content("{\"id\":\"" + corrected + "\",\"reason\":\"Revisão da observação\"}"))
        .andExpect(status().isOk());
    http.perform(
            post("/api/v1/service-orders/revisions/" + corrected + "/seal")
                .with(writer)
                .contentType("application/json")
                .content("{\"expectedVersion\":1,\"findings\":" + findings + "}"))
        .andExpect(status().isOk());
    assertEquals(1L, jdbc.sql("select count(*) from nao_conformidade").query(Long.class).single());
    assertEquals(
        2L, jdbc.sql("select count(*) from nao_conformidade_revisao").query(Long.class).single());
    jdbc.sql("insert into usuario_frente values (?,?)").params(otherActor, front).update();
    var supervisor =
        jwt()
            .jwt(token -> token.subject("other"))
            .authorities(new SimpleGrantedAuthority("SCOPE_maintenance:supervise"));
    var executor =
        jwt()
            .jwt(token -> token.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_maintenance:write"));
    http.perform(
            post("/api/v1/nonconformities/" + finding + "/assign")
                .with(supervisor)
                .contentType("application/json")
                .content(
                    "{\"expectedVersion\":1,\"responsibleId\":\""
                        + actor
                        + "\",\"deadline\":\"2027-01-01T00:00:00Z\"}"))
        .andExpect(status().isOk());
    UUID previousCycle = null;
    for (int attempt = 0; attempt < 2; attempt++) {
      int base = 2 + attempt * 2;
      http.perform(
              post("/api/v1/nonconformities/" + finding + "/submit")
                  .with(executor)
                  .contentType("application/json")
                  .content(
                      "{\"expectedVersion\":"
                          + base
                          + ",\"description\":\"Troca da"
                          + " vedação\",\"startedAt\":\"2026-01-01T00:00:00Z\"}"))
          .andExpect(status().isOk());
      UUID cycle =
          jdbc.sql("select id from ciclo_tratamento where encerrado_em is null")
              .query(UUID.class)
              .single();
      String review =
          "{\"expectedVersion\":"
              + (base + 1)
              + ",\"cycleId\":\""
              + cycle
              + "\",\"approved\":"
              + (attempt == 1)
              + ",\"observation\":\"Verificação registrada\"}";
      if (previousCycle != null) {
        http.perform(
                post("/api/v1/nonconformities/" + finding + "/review")
                    .with(supervisor)
                    .contentType("application/json")
                    .content(review.replace(cycle.toString(), previousCycle.toString())))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.code").value("CYCLE_CONFLICT"));
      }
      http.perform(
              post("/api/v1/nonconformities/" + finding + "/review")
                  .with(
                      jwt()
                          .jwt(token -> token.subject("technician"))
                          .authorities(new SimpleGrantedAuthority("SCOPE_maintenance:supervise")))
                  .contentType("application/json")
                  .content(review))
          .andExpect(status().isForbidden());
      http.perform(
              post("/api/v1/nonconformities/" + finding + "/review")
                  .with(supervisor)
                  .contentType("application/json")
                  .content(review))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.situacao").value(attempt == 1 ? "COMPLETED" : "IN_PROGRESS"));
      http.perform(
              post("/api/v1/nonconformities/" + finding + "/review")
                  .with(supervisor)
                  .contentType("application/json")
                  .content(review))
          .andExpect(status().isConflict());
      previousCycle = cycle;
    }
    assertEquals(
        2L, jdbc.sql("select count(*) from validacao_correcao").query(Long.class).single());
    http.perform(
            get("/api/v1/indicators")
                .param("workFrontId", front.toString())
                .param("from", java.time.Instant.now().minusSeconds(86400).toString())
                .param("to", java.time.Instant.now().plusSeconds(86400).toString())
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.completedOrders").value(1))
        .andExpect(jsonPath("$.ordersWithNonconformities").value(1))
        .andExpect(jsonPath("$.cohortSize").value(1))
        .andExpect(jsonPath("$.cohortCompleted").value(1))
        .andExpect(jsonPath("$.conformityRatio").value(0));
  }

  @Test
  void concurrentReservationsRejectOverlapAndKeepSeparateIdentities() throws Exception {
    var gate = new java.util.concurrent.CountDownLatch(1);
    try (var workers = java.util.concurrent.Executors.newFixedThreadPool(2)) {
      java.util.concurrent.Callable<Integer> reserve =
          () -> {
            gate.await();
            return http.perform(
                    post("/api/v1/schedule")
                        .with(
                            jwt()
                                .jwt(token -> token.subject("technician"))
                                .authorities(new SimpleGrantedAuthority("SCOPE_orders:write")))
                        .contentType("application/json")
                        .content(
                            "{\"id\":\""
                                + UUID.randomUUID()
                                + "\",\"equipmentId\":\""
                                + equipment
                                + "\",\"responsibleId\":\""
                                + actor
                                + "\",\"startsAt\":\"2026-12-10T10:00:00Z\",\"endsAt\":\"2026-12-10T11:00:00Z\"}"))
                .andReturn()
                .getResponse()
                .getStatus();
          };
      var first = workers.submit(reserve);
      var second = workers.submit(reserve);
      gate.countDown();
      assertEquals(
          java.util.List.of(200, 409),
          java.util.stream.Stream.of(
                  first.get(10, java.util.concurrent.TimeUnit.SECONDS),
                  second.get(10, java.util.concurrent.TimeUnit.SECONDS))
              .sorted()
              .toList());
    }
    UUID separate = UUID.randomUUID();
    http.perform(
            post("/api/v1/schedule")
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:write")))
                .contentType("application/json")
                .content(
                    "{\"id\":\""
                        + separate
                        + "\",\"equipmentId\":\""
                        + equipment
                        + "\",\"responsibleId\":\""
                        + actor
                        + "\",\"startsAt\":\"2026-12-10T11:00:00Z\",\"endsAt\":\"2026-12-10T12:00:00Z\"}"))
        .andExpect(status().isOk());
    assertEquals(
        2L,
        jdbc.sql("select count(distinct id) from agendamento_ordem_servico")
            .query(Long.class)
            .single());
  }

  @Test
  void concurrentCancellationsCommitOnlyOneChange() throws Exception {
    UUID id = UUID.randomUUID();
    create(id);
    var gate = new java.util.concurrent.CountDownLatch(1);
    try (var workers = java.util.concurrent.Executors.newFixedThreadPool(2)) {
      java.util.concurrent.Callable<Integer> cancel =
          () -> {
            gate.await();
            return http.perform(
                    post("/api/v1/service-orders/" + id + "/cancel")
                        .with(
                            jwt()
                                .jwt(token -> token.subject("technician"))
                                .authorities(new SimpleGrantedAuthority("SCOPE_orders:write")))
                        .contentType("application/json")
                        .content("{\"expectedVersion\":1,\"reason\":\"Sem disponibilidade\"}"))
                .andReturn()
                .getResponse()
                .getStatus();
          };
      var first = workers.submit(cancel);
      var second = workers.submit(cancel);
      gate.countDown();
      var results =
          java.util.stream.Stream.of(
                  first.get(10, java.util.concurrent.TimeUnit.SECONDS),
                  second.get(10, java.util.concurrent.TimeUnit.SECONDS))
              .sorted()
              .toList();
      assertEquals(java.util.List.of(200, 409), results);
    }
    assertEquals(
        2L,
        jdbc.sql("select count(*) from auditoria where ordem_servico_id=?")
            .param(id)
            .query(Long.class)
            .single());
  }

  @Autowired
  @org.springframework.beans.factory.annotation.Qualifier("requestMappingHandlerMapping")
  org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping mappings;

  @Autowired tools.jackson.databind.ObjectMapper json;

  @Test
  void exposesOpenApiWithoutRemovingBusinessAuthorization() throws Exception {
    http.perform(get("/v3/api-docs"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.info.title").value("Flapa API"))
        .andExpect(jsonPath("$.security[0].bearerAuth").isArray())
        .andExpect(jsonPath("$.paths['/api/v1/service-orders'].post.requestBody").exists())
        .andExpect(
            jsonPath("$.paths['/api/v1/service-orders/{id}/cancel'].post.description")
                .value(org.hamcrest.Matchers.containsString("orders:write")))
        .andExpect(
            jsonPath("$.paths['/api/v1/nonconformities/{id}/review'].post.description")
                .value(org.hamcrest.Matchers.containsString("maintenance:supervise")))
        .andExpect(
            jsonPath(
                    "$.paths['/api/v1/service-orders/revisions/{revisionId}/items/{itemId}/evidence'].post.requestBody.content['multipart/form-data']")
                .exists())
        .andExpect(jsonPath("$.paths['/api/v1/reports/{id}/file'].get").exists())
        .andExpect(jsonPath("$.paths['/api/v1/sync/operations'].post").exists())
        .andExpect(jsonPath("$.paths['/api/v1/indicators'].get").exists())
        .andExpect(jsonPath("$.paths['/api/v1/service-orders'].post.parameters").doesNotExist());
    String specification =
        http.perform(get("/v3/api-docs")).andReturn().getResponse().getContentAsString();
    var paths = json.readTree(specification).get("paths");
    mappings
        .getHandlerMethods()
        .forEach(
            (mapping, handler) -> {
              if (!handler.getBeanType().getPackageName().startsWith("com.asagitech.management"))
                return;
              mapping
                  .getPatternValues()
                  .forEach(
                      path -> {
                        String documented =
                            path.replace("{kind:components|defect-types}", "{kind}");
                        assertTrue(paths.has(documented), "Rota não documentada: " + path);
                        mapping
                            .getMethodsCondition()
                            .getMethods()
                            .forEach(
                                method -> {
                                  var operation =
                                      paths
                                          .get(documented)
                                          .get(method.name().toLowerCase(java.util.Locale.ROOT));
                                  assertNotNull(
                                      operation,
                                      "Operação não documentada: " + method + " " + path);
                                  assertTrue(
                                      operation.has("summary"), "Operação sem resumo: " + path);
                                });
                      });
            });
    assertEquals(
        "binary",
        paths
            .get("/api/v1/reports/{id}/file")
            .get("get")
            .get("responses")
            .get("200")
            .get("content")
            .get("application/pdf")
            .get("schema")
            .get("format")
            .asText());
    java.nio.file.Files.writeString(java.nio.file.Path.of("target/openapi.json"), specification);
    http.perform(get("/v3/api-docs.yaml")).andExpect(status().isOk());
    http.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
    http.perform(get("/api/v1/service-orders").param("workFrontId", front.toString()))
        .andExpect(status().isUnauthorized());
    http.perform(
            post("/api/v1/service-orders")
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read")))
                .contentType("application/json")
                .content("{}"))
        .andExpect(status().isForbidden());
  }
}
