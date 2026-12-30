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
      "spring.kafka.consumer.auto-offset-reset=earliest",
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
  void uploadsDownloadsAndRemovesMp4WithReplayAuthorizationAndPreservedBytes() throws Exception {
    UUID order = UUID.randomUUID(), revision = UUID.randomUUID(), template = UUID.randomUUID(),
        version = UUID.randomUUID(), group = UUID.randomUUID(), item = UUID.randomUUID(), evidence = UUID.randomUUID();
    create(order);
    UUID category = jdbc.sql("select id from categoria_equipamento limit 1").query(UUID.class).single();
    jdbc.sql("insert into modelo_checklist values (?,'Vídeo de inspeção',?)").params(template, category).update();
    jdbc.sql("insert into versao_checklist values (?,?,1,'DRAFT')").params(version, template).update();
    jdbc.sql("insert into grupo_checklist values (?,?,'Grupo',1)").params(group, version).update();
    jdbc.sql("insert into item_checklist values (?,?,'VIDEO','Verificação visual',1,true,false,false,false)").params(item, group).update();
    jdbc.sql("update versao_checklist set situacao='PUBLISHED' where id=?").param(version).update();
    var writer = jwt().jwt(t -> t.subject("technician")).authorities(new SimpleGrantedAuthority("SCOPE_orders:write"));
    var reader = jwt().jwt(t -> t.subject("technician")).authorities(new SimpleGrantedAuthority("SCOPE_orders:read"));
    http.perform(post("/api/v1/service-orders/" + order + "/revisions").with(writer).contentType("application/json")
        .content("{\"id\":\"" + revision + "\",\"checklistVersionId\":\"" + version + "\"}"))
        .andExpect(status().isOk());
    http.perform(post("/api/v1/service-orders/revisions/" + revision + "/answers").with(writer).contentType("application/json")
        .content("{\"expectedVersion\":1,\"responses\":[{\"itemId\":\"" + item + "\",\"condition\":\"CONFORMING\",\"observation\":\"Conferido\"}]}"))
        .andExpect(status().isOk());
    byte[] video;
    try (var stream = getClass().getResourceAsStream("/media/inspection-h264.mp4")) { video = stream.readAllBytes(); }
    String upload = "/api/v1/service-orders/revisions/" + revision + "/items/" + item + "/evidence";
    for (int retry = 0; retry < 2; retry++) {
      http.perform(multipart(upload).with(writer).file(new org.springframework.mock.web.MockMultipartFile("file", "teste.mp4", "text/plain", video))
          .param("id", evidence.toString()).param("expectedVersion", "2"))
          .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(3));
    }
    http.perform(get("/api/v1/service-orders/evidence/" + evidence).with(reader))
        .andExpect(status().isOk()).andExpect(content().contentType("video/mp4"))
        .andExpect(content().bytes(video)).andExpect(header().string("X-Content-Type-Options", "nosniff"));
    http.perform(get("/api/v1/service-orders/evidence/" + evidence).with(jwt().jwt(t -> t.subject("other")).authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isForbidden());
    http.perform(multipart(upload).with(writer).file(new org.springframework.mock.web.MockMultipartFile("file", "truncado.mp4", "video/mp4", java.util.Arrays.copyOf(video, video.length / 2)))
        .param("id", UUID.randomUUID().toString()).param("expectedVersion", "3"))
        .andExpect(status().isUnprocessableEntity());
    String remove = "/api/v1/service-orders/revisions/" + revision + "/evidence/" + evidence + "/remove";
    for (int retry = 0; retry < 2; retry++) {
      http.perform(post(remove).with(writer).contentType("application/json").content("{\"expectedVersion\":3,\"reason\":\"Vídeo incorreto\"}"))
          .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(4));
    }
    http.perform(get("/api/v1/service-orders/evidence/" + evidence).with(reader)).andExpect(status().isNotFound());
    assertArrayEquals(video, jdbc.sql("select conteudo from evidencia_resposta where id=?").param(evidence).query(byte[].class).single());
  }

  @Test
  void recordsIndependentFleetStatesWithVersionAndAudit() throws Exception {
    var manager = jwt().jwt(t -> t.subject("technician")).authorities(
        new SimpleGrantedAuthority("SCOPE_catalog:write"), new SimpleGrantedAuthority("SCOPE_orders:read"));
    String url = "/api/v1/catalog/equipment/" + equipment;
    String availability = """
        {"expectedVersion":1,"reason":"Oficina programada","availability":"MAINTENANCE"}
        """;
    http.perform(get(url).with(manager)).andExpect(status().isOk())
        .andExpect(jsonPath("$.availability").doesNotExist()).andExpect(jsonPath("$.operation").doesNotExist());
    http.perform(post(url + "/operational-state").with(manager).contentType("application/json")
        .content("""
            {"expectedVersion":1,"reason":"Dois eixos","availability":"MAINTENANCE","operation":"STOPPED"}
            """)).andExpect(status().isUnprocessableEntity());
    assertThrows(org.springframework.dao.DataIntegrityViolationException.class,
        () -> jdbc.sql("update equipamento set disponibilidade='INVALID' where id=?").param(equipment).update());
    http.perform(post(url + "/operational-state").with(manager).contentType("application/json")
        .content(availability)).andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(2)).andExpect(jsonPath("$.availability").value("MAINTENANCE"))
        .andExpect(jsonPath("$.operation").doesNotExist());
    http.perform(post(url + "/operational-state").with(manager).contentType("application/json")
        .content(availability)).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(2));
    http.perform(post(url + "/operational-state").with(manager).contentType("application/json")
        .content(availability.replace("MAINTENANCE", "AVAILABLE"))).andExpect(status().isConflict());
    http.perform(post(url + "/operational-state").with(manager).contentType("application/json")
        .content("""
            {"expectedVersion":2,"reason":"Atividade retomada","operation":"OPERATING"}
            """)).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(3));
    http.perform(post(url + "/deactivate").with(manager).contentType("application/json")
        .content("""
            {"expectedVersion":3,"reason":"Baixa cadastral"}
            """)).andExpect(status().isOk());
    http.perform(post(url + "/reactivate").with(manager).contentType("application/json")
        .content("""
            {"expectedVersion":4,"reason":"Reativação cadastral"}
            """)).andExpect(status().isOk());
    http.perform(get("/api/v1/catalog/equipment").param("workFrontId", front.toString()).with(manager))
        .andExpect(status().isOk()).andExpect(jsonPath("$[0].active").value(true))
        .andExpect(jsonPath("$[0].availability").value("MAINTENANCE"))
        .andExpect(jsonPath("$[0].operation").value("OPERATING"));
    http.perform(get(url + "/history").with(manager)).andExpect(status().isOk())
        .andExpect(jsonPath("$[0].reason").value("Oficina programada"))
        .andExpect(jsonPath("$[0].actorId").value(actor.toString()))
        .andExpect(jsonPath("$[0].availability").value("MAINTENANCE"))
        .andExpect(jsonPath("$[1].operation").value("OPERATING"));
  }

  @Test
  void searchesTheCompleteScopedOrderPopulationBeforeCountingAndPaging() throws Exception {
    var reader = jwt().jwt(token -> token.subject("technician"))
        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"));
    jdbc.sql("""
        insert into ordem_servico(id,equipamento_id,frente_trabalho_id,criada_por_id,aberta_em,situacao,versao)
        select gen_random_uuid(), ?, ?, ?, '2026-12-15 10:00:00+00'::timestamptz + i * interval '1 minute', 'OPEN', 1
        from generate_series(1,105) i
        """).params(equipment, front, actor).update();
    UUID last = jdbc.sql("select id from ordem_servico where frente_trabalho_id=? order by aberta_em desc limit 1")
        .param(front).query(UUID.class).single();
    http.perform(get("/api/v1/service-orders").with(reader)
            .param("workFrontId", front.toString()).param("limit", "50")
            .param("q", last.toString().toUpperCase(java.util.Locale.ROOT)))
        .andExpect(status().isOk())
        .andExpect(header().string("X-Total-Count", "1"))
        .andExpect(header().string("X-Has-Next", "false"))
        .andExpect(jsonPath("$[0].id").value(last.toString()));
    http.perform(get("/api/v1/service-orders").with(reader)
            .param("workFrontId", front.toString()).param("equipmentId", equipment.toString())
            .param("q", "FL-001").param("status", "OPEN").param("sort", "latest").param("limit", "50"))
        .andExpect(status().isOk())
        .andExpect(header().string("X-Total-Count", "105"))
        .andExpect(header().string("X-Has-Next", "true"))
        .andExpect(jsonPath("$[0].id").value(last.toString()));
    http.perform(get("/api/v1/service-orders").with(reader)
            .param("workFrontId", otherFront.toString()).param("q", last.toString()))
        .andExpect(status().isForbidden());
  }

  @Test
  void preservesOptionalYearAndInternalCode() throws Exception {
    UUID model = jdbc.sql("select modelo_id from equipamento where id=?").param(equipment).query(UUID.class).single();
    var manager = jwt().jwt(t -> t.subject("technician")).authorities(new SimpleGrantedAuthority("SCOPE_catalog:write"), new SimpleGrantedAuthority("SCOPE_orders:read"));
    http.perform(post("/api/v1/catalog/equipment/"+equipment+"/edit").with(manager).contentType("application/json").content("""
        {"expectedVersion":1,"modelId":"%s","fleetNumber":"FL-001","identification":{"manufactureYear":2020,"internalCode":"Frente A / máquina 001"}}
        """.formatted(model)))
        .andExpect(status().isOk()).andExpect(jsonPath("$.identification.manufactureYear").value(2020))
        .andExpect(jsonPath("$.identification.internalCode").value("Frente A / máquina 001"));
    http.perform(get("/api/v1/catalog/equipment?workFrontId="+front).with(manager))
        .andExpect(status().isOk()).andExpect(jsonPath("$[0].manufactureYear").value(2020))
        .andExpect(jsonPath("$[0].internalCode").value("Frente A / máquina 001"));
  }
  @Test
  void concurrentTransfersPreserveOneOpenAllocationAndHistoricalFront() throws Exception {
    UUID order = UUID.randomUUID();
    create(order);
    jdbc.sql("insert into usuario_frente values(?,?)").params(actor,otherFront).update();
    var ready = new java.util.concurrent.CountDownLatch(2);
    var release = new java.util.concurrent.CountDownLatch(1);
    var workers = java.util.concurrent.Executors.newFixedThreadPool(2);
    try {
      java.util.function.Function<String, java.util.concurrent.Callable<Integer>> transfer = reason -> () -> {
        ready.countDown();
        if (!release.await(10, java.util.concurrent.TimeUnit.SECONDS)) throw new IllegalStateException("Barreira não liberada");
        return http.perform(post("/api/v1/catalog/equipment/"+equipment+"/transfer")
          .with(jwt().jwt(t -> t.subject("technician")).authorities(new SimpleGrantedAuthority("SCOPE_catalog:write")))
          .contentType("application/json").content("""
          {"expectedVersion":1,"workFrontId":"%s","reason":"%s"}
          """.formatted(otherFront,reason))).andReturn().getResponse().getStatus();
      };
      var first = workers.submit(transfer.apply("Primeira intenção"));
      var second = workers.submit(transfer.apply("Segunda intenção"));
      assertTrue(ready.await(10, java.util.concurrent.TimeUnit.SECONDS));
      release.countDown();
      var codes = new java.util.ArrayList<>(java.util.List.of(first.get(20, java.util.concurrent.TimeUnit.SECONDS),second.get(20, java.util.concurrent.TimeUnit.SECONDS)));
      codes.sort(Integer::compareTo);
      assertEquals(java.util.List.of(200,409),codes);
    } finally { release.countDown(); workers.shutdownNow(); }
    assertEquals(1L,jdbc.sql("select count(*) from lotacao_equipamento where equipamento_id=? and fim is null").param(equipment).query(Long.class).single());
    assertEquals(2L,jdbc.sql("select count(*) from lotacao_equipamento where equipamento_id=?").param(equipment).query(Long.class).single());
    assertEquals(1L,jdbc.sql("select count(*) from historico_equipamento where equipamento_id=? and acao='TRANSFERRED'").param(equipment).query(Long.class).single());
    assertEquals(front,jdbc.sql("select frente_trabalho_id from ordem_servico where id=?").param(order).query(UUID.class).single());
  }
  @Test
  void declaredHeaderCannotReplaceAuthenticatedActor() throws Exception {
    http.perform(
            get("/api/v1/catalog/work-fronts")
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read")))
                .header("X-Actor-Id", otherActor.toString()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].id").value(front.toString()));
    http.perform(get("/api/v1/catalog/work-fronts").header("X-Actor-Id", actor.toString()))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void startsInspectionOnceAndRequiresConfirmedRevisionBeforeCompletion() throws Exception {
    UUID id = UUID.randomUUID();
    var writer =
        jwt()
            .jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_orders:write"));
    http.perform(
            post("/api/v1/service-orders")
                .with(writer)
                .contentType("application/json")
                .content("{\"id\":\"" + id + "\",\"equipmentId\":\"" + equipment + "\"}"))
        .andExpect(status().isOk());
    for (int attempt = 0; attempt < 2; attempt++) {
      http.perform(
              post("/api/v1/service-orders/" + id + "/start")
                  .with(writer)
                  .contentType("application/json")
                  .content("{\"expectedVersion\":1}"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
          .andExpect(jsonPath("$.responsibleId").value(actor.toString()))
          .andExpect(jsonPath("$.startedAt").isNotEmpty())
          .andExpect(jsonPath("$.version").value(2));
    }
    http.perform(
            post("/api/v1/service-orders/" + id + "/complete")
                .with(writer)
                .contentType("application/json")
                .content("{\"expectedVersion\":2}"))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.code").value("REVISION_NOT_CONFIRMED"));
    assertEquals(
        1L,
        jdbc.sql(
                "select count(*) from auditoria where ordem_servico_id=? and"
                    + " acao='ServiceOrderStarted'")
            .param(id)
            .query(Long.class)
            .single());
  }

  @Test
  void inspectionListIncludesCentralEquipmentAndExecutionContext() throws Exception {
    UUID id = UUID.randomUUID();
    http.perform(
            post("/api/v1/service-orders")
                .with(
                    jwt()
                        .jwt(t -> t.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:write")))
                .contentType("application/json")
                .content("{\"id\":\"" + id + "\",\"equipmentId\":\"" + equipment + "\"}"))
        .andExpect(status().isOk());
    http.perform(
            get("/api/v1/service-orders")
                .param("workFrontId", front.toString())
                .with(
                    jwt()
                        .jwt(t -> t.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].context.fleetNumber").value("FL-001"))
        .andExpect(jsonPath("$[0].context.equipmentName").value("Modelo"))
        .andExpect(jsonPath("$[0].context.authorName").value("Técnico"))
        .andExpect(jsonPath("$[0].context.progress").value(0));
  }

  @Test
  void reactivatesEquipmentWithoutLosingHistoryAndReplaysIdenticalCommand() throws Exception {
    http.perform(
            post("/api/v1/catalog/equipment/" + equipment + "/deactivate")
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write")))
                .contentType("application/json")
                .content("{\"expectedVersion\":1,\"reason\":\"Baixa temporária\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.active").value(false));
    for (int attempt = 0; attempt < 2; attempt++) {
      http.perform(
              post("/api/v1/catalog/equipment/" + equipment + "/reactivate")
                  .with(
                      jwt()
                          .jwt(token -> token.subject("technician"))
                          .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write")))
                  .contentType("application/json")
                  .content("{\"expectedVersion\":2,\"reason\":\"Retorno autorizado\"}"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.active").value(true))
          .andExpect(jsonPath("$.version").value(3));
    }
    assertEquals(
        1L,
        jdbc.sql(
                "select count(*) from historico_equipamento where equipamento_id=? and"
                    + " acao='REACTIVATED'")
            .param(equipment)
            .query(Long.class)
            .single());
  }

  @Test
  void equipmentIdentificationSurvivesRoundTripAndPlateCannotBeReused() throws Exception {
    UUID model =
        jdbc.sql("select modelo_id from equipamento where id=?")
            .param(equipment)
            .query(UUID.class)
            .single();
    UUID id = UUID.randomUUID();
    String body =
        "{\"id\":\""
            + id
            + "\",\"modelId\":\""
            + model
            + "\",\"workFrontId\":\""
            + front
            + "\",\"fleetNumber\":\"FL-IDENT\",\"identification\":{\"assetNumber\":\" P-01"
            + " \",\"licensePlate\":\"abc-1d23\",\"serialNumber\":\" SN-01 \",\"qrToken\":\" QR-01"
            + " \"}}";
    http.perform(
            post("/api/v1/catalog/equipment")
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write")))
                .contentType("application/json")
                .content(body))
        .andExpect(status().isOk());
    http.perform(
            get("/api/v1/catalog/equipment/" + id)
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.identification.licensePlate").value("ABC1D23"))
        .andExpect(jsonPath("$.identification.serialNumber").value("SN-01"));
    http.perform(
            post("/api/v1/catalog/equipment/" + id + "/edit")
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write")))
                .contentType("application/json")
                .content(
                    "{\"expectedVersion\":1,\"modelId\":\""
                        + model
                        + "\",\"fleetNumber\":\"FL-IDENT-EDIT\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.identification.licensePlate").value("ABC1D23"));
    String duplicate =
        body.replace(id.toString(), UUID.randomUUID().toString()).replace("FL-IDENT", "FL-OTHER");
    http.perform(
            post("/api/v1/catalog/equipment")
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write")))
                .contentType("application/json")
                .content(duplicate))
        .andExpect(status().isConflict());
  }

  @Test
  void fleetPageIncludesNamesIdentifiersAndInactiveEquipmentWhenRequested() throws Exception {
    jdbc.sql("update equipamento set ativo=false, placa='ABC1234', patrimonio='P-001' where id=?")
        .param(equipment)
        .update();
    http.perform(
            get("/api/v1/catalog/equipment")
                .param("workFrontId", front.toString())
                .param("includeInactive", "true")
                .param("q", "ABC1234")
                .with(
                    jwt()
                        .jwt(token -> token.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isOk())
        .andExpect(header().string("X-Total-Count", "1"))
        .andExpect(jsonPath("$[0].id").value(equipment.toString()))
        .andExpect(jsonPath("$[0].manufacturerName").value("Fabricante"))
        .andExpect(jsonPath("$[0].licensePlate").value("ABC1234"))
        .andExpect(jsonPath("$[0].active").value(false));
  }

  @Test
  void radarUsesCentralSamplesAndFrontendFormulas() throws Exception {
    var supervisor =
        jwt()
            .jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_maintenance:supervise"));
    var reader =
        jwt()
            .jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"));
    UUID id = UUID.randomUUID();
    String body =
        "{\"id\":\""
            + id
            + "\",\"equipmentId\":\""
            + equipment
            + "\",\"period\":\"2026-01\",\"operatingHours\":100,\"repairHours\":20,\"resolvedFailures\":2,\"sourceReference\":\"Boletim"
            + " 01\",\"causes\":[{\"name\":\"Vazamento\",\"quantity\":2}]}";
    http.perform(
            post("/api/v1/indicators/radar/records")
                .with(supervisor)
                .contentType("application/json")
                .content(body))
        .andExpect(status().isOk());
    http.perform(
            post("/api/v1/indicators/radar/records")
                .with(supervisor)
                .contentType("application/json")
                .content(body))
        .andExpect(status().isOk());
    http.perform(
            get("/api/v1/indicators/radar")
                .with(reader)
                .param("workFrontId", front.toString())
                .param("from", "2026-01")
                .param("to", "2026-02")
                .param("horizonHours", "50"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.total.mtbf").value(50))
        .andExpect(jsonPath("$.total.mttr").value(10))
        .andExpect(jsonPath("$.total.falhasResolvidas").value(2))
        .andExpect(
            jsonPath("$.reliability")
                .value(org.hamcrest.Matchers.closeTo(Math.exp(-1), 0.000001), Double.class))
        .andExpect(jsonPath("$.paretoCauses[0].acumulado").value(100))
        .andExpect(jsonPath("$.serie[0].periodo").value("2026-01"));
    http.perform(
            get("/api/v1/indicators/radar")
                .with(reader)
                .param("workFrontId", otherFront.toString())
                .param("from", "2026-01")
                .param("to", "2026-02"))
        .andExpect(status().isForbidden());
    http.perform(
            get("/api/v1/indicators/radar")
                .with(reader)
                .param("workFrontId", front.toString())
                .param("from", "2025-01")
                .param("to", "2025-02"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.total.mtbf").value(org.hamcrest.Matchers.nullValue()));
    http.perform(
            post("/api/v1/indicators/radar/records")
                .with(supervisor)
                .contentType("application/json")
                .content(body.replace("100,", "-1,")))
        .andExpect(status().isUnprocessableEntity());
    http.perform(get("/api/v1/indicators/radar/records/" + id).with(reader))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.sample.sourceReference").value("Boletim 01"));
    http.perform(
            post("/api/v1/indicators/radar/records")
                .with(reader)
                .contentType("application/json")
                .content(body))
        .andExpect(status().isForbidden());
    http.perform(
            post("/api/v1/indicators/radar/records")
                .with(supervisor)
                .contentType("application/json")
                .content(body.replace(id.toString(), UUID.randomUUID().toString())))
        .andExpect(status().isConflict());
    http.perform(
            post("/api/v1/indicators/radar/records")
                .with(supervisor)
                .contentType("application/json")
                .content(body.replace("100,", "101,")))
        .andExpect(status().isConflict());
    assertThrows(
        org.springframework.dao.DataAccessException.class,
        () -> jdbc.sql("update amostra_radar set horas_operacao=0 where id=?").param(id).update());
    assertThrows(
        org.springframework.dao.DataIntegrityViolationException.class,
        () ->
            jdbc.sql(
                    "insert into amostra_radar select"
                        + " ?,equipamento_id,frente_trabalho_id,frota,'2025-01-01',10,1,2,fonte,registrada_por_id,registrada_em"
                        + " from amostra_radar where id=?")
                .params(UUID.randomUUID(), id)
                .update());
    jdbc.sql("update equipamento set frota='FL-RENAMED' where id=?").param(equipment).update();
    http.perform(
            post("/api/v1/indicators/radar/records")
                .with(supervisor)
                .contentType("application/json")
                .content(
                    body.replace(id.toString(), UUID.randomUUID().toString())
                        .replace("2026-01", "2026-02")))
        .andExpect(status().isOk());
    http.perform(
            get("/api/v1/indicators/radar")
                .with(reader)
                .param("workFrontId", front.toString())
                .param("from", "2026-01")
                .param("to", "2026-03"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.paretoEquipment.length()").value(1))
        .andExpect(jsonPath("$.paretoEquipment[0].equipmentId").value(equipment.toString()))
        .andExpect(jsonPath("$.paretoEquipment[0].quantidade").value(4));
  }

  @Test
  void orderSearchFiltersBeforePaginationAndReturnsTotals() throws Exception {
    UUID first = UUID.randomUUID(), second = UUID.randomUUID();
    create(first);
    create(second);
    jdbc.sql("update ordem_servico set aberta_em='2026-01-01T00:00:00Z' where id=?")
        .param(first)
        .update();
    jdbc.sql("update ordem_servico set aberta_em='2026-02-01T00:00:00Z' where id=?")
        .param(second)
        .update();
    var reader =
        jwt()
            .jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"));
    http.perform(
            get("/api/v1/service-orders")
                .with(reader)
                .param("workFrontId", front.toString())
                .param("equipmentId", equipment.toString())
                .param("status", "OPEN")
                .param("from", "2026-01-01T00:00:00Z")
                .param("to", "2026-02-01T00:00:00Z")
                .param("limit", "1"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].id").value(first.toString()))
        .andExpect(header().string("X-Total-Count", "1"))
        .andExpect(header().string("X-Has-Next", "false"));
    http.perform(
            get("/api/v1/service-orders")
                .with(reader)
                .param("workFrontId", front.toString())
                .param("limit", "1"))
        .andExpect(status().isOk())
        .andExpect(header().string("X-Total-Count", "2"))
        .andExpect(header().string("X-Has-Next", "true"));
    http.perform(
            get("/api/v1/service-orders")
                .with(reader)
                .param("workFrontId", front.toString())
                .param("offset", "10"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$").isEmpty())
        .andExpect(header().string("X-Total-Count", "2"))
        .andExpect(header().string("X-Has-Next", "false"));
    http.perform(
            post("/api/v1/service-orders/" + first + "/cancel")
                .with(
                    jwt()
                        .jwt(t -> t.subject("technician"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:write")))
                .contentType("application/json")
                .content("{\"expectedVersion\":1,\"reason\":\"Teste\"}"))
        .andExpect(status().isOk());
    http.perform(
            get("/api/v1/service-orders")
                .with(reader)
                .param("workFrontId", front.toString())
                .param("status", "CANCELLED"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].id").value(first.toString()))
        .andExpect(header().string("X-Total-Count", "1"));
    http.perform(
            get("/api/v1/service-orders").with(reader).param("workFrontId", otherFront.toString()))
        .andExpect(status().isForbidden());
    http.perform(
            get("/api/v1/service-orders")
                .with(reader)
                .param("workFrontId", front.toString())
                .param("equipmentId", UUID.randomUUID().toString()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$").isEmpty())
        .andExpect(header().string("X-Total-Count", "0"));
    http.perform(
            get("/api/v1/service-orders")
                .with(reader)
                .param("workFrontId", front.toString())
                .param("from", "2026-02-01T00:00:00Z")
                .param("to", "2026-01-01T00:00:00Z"))
        .andExpect(status().isUnprocessableEntity());
  }

  @Test
  void openApiDescribesQueryResponsesAndErrors() throws Exception {
    var spec =
        json.readTree(
            http.perform(get("/v3/api-docs")).andReturn().getResponse().getContentAsString());
    var schemas = spec.path("components").path("schemas");
    assertTrue(schemas.path("NonconformitiesDetails").path("properties").has("cycleId"));
    assertTrue(schemas.path("AnalyticsDashboard").path("properties").has("reliability"));
    assertTrue(schemas.path("ChecklistsDetails").path("properties").has("items"));
    assertTrue(schemas.path("NotificationsNotification").path("properties").has("readAt"));
    assertTrue(spec.path("paths").path("/api/v1/nonconformities").has("get"));
    assertTrue(
        spec.path("paths")
            .path("/api/v1/nonconformities")
            .path("get")
            .path("responses")
            .has("401"));
  }

  @Test
  void errorsHaveStableContractAndValidationFields() throws Exception {
    http.perform(get("/api/v1/service-orders").param("workFrontId", front.toString()))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"))
        .andExpect(jsonPath("$.detail").isString())
        .andExpect(jsonPath("$.fieldErrors").isArray());
    var reader =
        jwt()
            .jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"));
    http.perform(
            post("/api/v1/service-orders")
                .with(reader)
                .contentType("application/json")
                .content("{}"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    var writer =
        jwt()
            .jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_orders:write"));
    http.perform(
            post("/api/v1/service-orders")
                .with(writer)
                .contentType("application/json")
                .content("{}"))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.code").value("INVALID_REQUEST"))
        .andExpect(jsonPath("$.fieldErrors[?(@.field == 'id')]").isNotEmpty());
    http.perform(get("/api/v1/service-orders").header("Authorization", "Bearer invalid"))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    http.perform(
            post("/api/v1/service-orders")
                .with(writer)
                .contentType("application/json")
                .content("{"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
    http.perform(get("/api/v1/nonconformities").with(reader))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors[0].field").value("workFrontId"));
    http.perform(
            get("/api/v1/nonconformities")
                .with(reader)
                .param("workFrontId", front.toString())
                .param("status", "INVALID"))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
    http.perform(get("/api/v1/service-orders/not-a-uuid").with(reader))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
    http.perform(
            get("/api/v1/nonconformities")
                .with(reader)
                .param("workFrontId", front.toString())
                .param("limit", "101"))
        .andExpect(status().isUnprocessableEntity());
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
                              true,
                              null)))));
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
        .andExpect(content().string(org.hamcrest.Matchers.containsString("Verificar freio")))
        .andExpect(jsonPath("$.checklist.id").value(first.toString()))
        .andExpect(jsonPath("$.checklist.number").value(1));
    http.perform(post("/api/v1/service-orders/" + oldOrder + "/revisions")
        .with(jwt().jwt(t -> t.subject("technician"))
            .authorities(new SimpleGrantedAuthority("SCOPE_orders:write")))
        .contentType("application/json")
        .content("{\"id\":\"" + oldRevision + "\",\"checklistVersionId\":\"" + first + "\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(oldRevision.toString()));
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
  void transferRequiresReasonAndPreservesItInTheAudit() throws Exception {
    jdbc.sql("insert into usuario_frente values(?,?)").params(actor, otherFront).update();
    var admin = jwt().jwt(t -> t.subject("technician"))
        .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write"));
    String url = "/api/v1/catalog/equipment/" + equipment + "/transfer";
    String body = "{\"expectedVersion\":1,\"workFrontId\":\"" + otherFront + "\"";
    http.perform(post(url).with(admin).contentType("application/json").content(body + "}"))
        .andExpect(status().isUnprocessableEntity());
    String command = body + ",\"reason\":\"Realocação para nova frente\"}";
    http.perform(post(url).with(admin).contentType("application/json").content(command))
        .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(2));
    http.perform(post(url).with(admin).contentType("application/json").content(command))
        .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(2));
    assertEquals("Realocação para nova frente",
        jdbc.sql("select motivo from historico_equipamento where equipamento_id=? and acao='TRANSFERRED'")
            .param(equipment).query(String.class).single());
    assertEquals(1L, jdbc.sql("select count(*) from historico_equipamento where equipamento_id=? and acao='TRANSFERRED'")
        .param(equipment).query(Long.class).single());
    http.perform(post(url).with(admin).contentType("application/json")
        .content(command.replace("Realocação para nova frente", "Outro motivo")))
        .andExpect(status().isConflict());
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
                .content("{\"expectedVersion\":1,\"workFrontId\":\"" + otherFront + "\",\"reason\":\"Realocação operacional\"}"))
        .andExpect(status().isForbidden());
    jdbc.sql("insert into usuario_frente values(?,?)").params(actor, otherFront).update();
    http.perform(
            post("/api/v1/catalog/equipment/" + equipment + "/transfer")
                .with(admin)
                .contentType("application/json")
                .content("{\"expectedVersion\":1,\"workFrontId\":\"" + otherFront + "\",\"reason\":\"Realocação operacional\"}"))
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
    http.perform(post("/api/v1/service-orders/revisions/" + revision + "/answers").with(writer)
        .contentType("application/json").content(answer.replace("CONFORMING", "NOT_APPLICABLE")))
        .andExpect(status().isUnprocessableContent())
        .andExpect(jsonPath("$.code").value("NOT_APPLICABLE_FORBIDDEN"));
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
    String orderPath = "/api/v1/service-orders/" + id;
    http.perform(
            post(orderPath + "/start")
                .with(writer)
                .contentType("application/json")
                .content("{\"expectedVersion\":1}"))
        .andExpect(status().isOk());
    http.perform(
            post(orderPath + "/complete")
                .with(writer)
                .contentType("application/json")
                .content("{\"expectedVersion\":2}"))
        .andExpect(status().isOk());
    String fulfillmentPath = "/api/v1/schedule/" + reservation + "/fulfill";
    String fulfillment = "{\"expectedVersion\":1,\"orderId\":\"" + id + "\"}";
    http.perform(
            post(fulfillmentPath).with(writer).contentType("application/json").content(fulfillment))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("SCHEDULE_REPORT_REQUIRED"));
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
    for (int attempt = 0; attempt < 2; attempt++) {
      http.perform(
              post(fulfillmentPath)
                  .with(writer)
                  .contentType("application/json")
                  .content(fulfillment))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.orderId").value(id.toString()))
          .andExpect(jsonPath("$.context.reportId").value(reportId.toString()))
          .andExpect(jsonPath("$.version").value(2));
    }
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
        .untilAsserted(() ->
            assertEquals(
                1L, jdbc.sql("select count(*) from notificacao").query(Long.class).single()));
    String event =
        jdbc.sql("select conteudo::text from evento_saida limit 1").query(String.class).single();
    kafka.send("flapa.notifications.v1", "replay", event).get();
    org.awaitility.Awaitility.await()
        .during(java.time.Duration.ofSeconds(1))
        .atMost(java.time.Duration.ofSeconds(5))
        .untilAsserted(() ->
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
    http.perform(get("/api/v1/service-orders/occurrences")
            .with(jwt().jwt(t->t.subject("technician")).authorities(new SimpleGrantedAuthority("SCOPE_orders:read")))
            .param("workFrontId",front.toString()))
        .andExpect(status().isOk()).andExpect(header().string("X-Total-Count","1"))
        .andExpect(jsonPath("$[0].status").value("UNCLASSIFIED"))
        .andExpect(jsonPath("$[0].nonconformityId").value(org.hamcrest.Matchers.nullValue()))
        .andExpect(jsonPath("$[0].severity").value(org.hamcrest.Matchers.nullValue()));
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
    assertThrows(
        org.springframework.dao.DataAccessException.class,
        () ->
            jdbc.sql(
                    "insert into"
                        + " ciclo_tratamento(id,nao_conformidade_id,numero,iniciado_em,submetido_em)"
                        + " values(?,?,1,now(),now())")
                .params(UUID.randomUUID(), finding)
                .update());
    UUID correctionEvidence = UUID.randomUUID();
    UUID previousCycle = null;
    for (int attempt = 0; attempt < 2; attempt++) {
      int base = 2 + attempt * 2;
      if (attempt == 0) {
        http.perform(
                post("/api/v1/nonconformities/" + finding + "/submit")
                    .with(executor)
                    .contentType("application/json")
                    .content(
                        "{\"expectedVersion\":2,\"description\":\"Correção sem"
                            + " comprovação\",\"startedAt\":\"2026-01-01T00:00:00Z\"}"))
            .andExpect(status().isUnprocessableEntity())
            .andExpect(jsonPath("$.code").value("CORRECTION_EVIDENCE_REQUIRED"));
      }

      if (attempt == 0) {
        http.perform(
                post("/api/v1/nonconformities/" + finding + "/submit")
                    .with(executor)
                    .contentType("application/json")
                    .content(
                        "{\"expectedVersion\":"
                            + base
                            + ",\"description\":\"Troca da"
                            + " vedação\",\"startedAt\":\"2026-01-01T00:00:00Z\",\"absenceReason\":\"Câmera"
                            + " indisponível, comprovação sujeita ao gestor\"}"))
            .andExpect(status().isOk());
      } else {
        http.perform(
                multipart("/api/v1/nonconformities/" + finding + "/submit")
                    .file(
                        new org.springframework.mock.web.MockMultipartFile(
                            "file", "invalid.png", "image/png", "not an image".getBytes()))
                    .param("evidenceId", correctionEvidence.toString())
                    .param("expectedVersion", Integer.toString(base))
                    .param("description", "Troca da vedação")
                    .param("startedAt", "2026-01-01T00:00:00Z")
                    .with(executor))
            .andExpect(status().isUnprocessableEntity());
        http.perform(
                multipart("/api/v1/nonconformities/" + finding + "/submit")
                    .file(
                        new org.springframework.mock.web.MockMultipartFile(
                            "file", "correction.png", "image/png", image.toByteArray()))
                    .param("evidenceId", correctionEvidence.toString())
                    .param("expectedVersion", Integer.toString(base))
                    .param("description", "Troca da vedação")
                    .param("startedAt", "2026-01-01T00:00:00Z")
                    .with(executor))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.cycles[1].evidence[0].id").value(correctionEvidence.toString()));
        http.perform(
                get("/api/v1/nonconformities/" + finding + "/evidence/" + correctionEvidence)
                    .with(photoReader))
            .andExpect(status().isOk())
            .andExpect(content().bytes(image.toByteArray()));
        assertThrows(
            org.springframework.dao.DataAccessException.class,
            () ->
                jdbc.sql(
                        "update acao_corretiva set descricao='Mutação indevida' where"
                            + " ciclo_tratamento_id in (select id from ciclo_tratamento where"
                            + " nao_conformidade_id=?)")
                    .param(finding)
                    .update());
        assertThrows(
            org.springframework.dao.DataAccessException.class,
            () ->
                jdbc.sql("update evidencia_correcao set nome='Mudança indevida' where id=?")
                    .param(correctionEvidence)
                    .update());
        assertThrows(
            org.springframework.dao.DataAccessException.class,
            () ->
                jdbc.sql(
                        "update ciclo_tratamento set justificativa_sem_evidencia='Mudança indevida'"
                            + " where nao_conformidade_id=?")
                    .param(finding)
                    .update());
        UUID outsider = UUID.randomUUID();
        jdbc.sql("insert into usuario values (?,'correction-outsider','Outra frente',true)")
            .param(outsider)
            .update();
        jdbc.sql("insert into usuario_frente values (?,?)").params(outsider, otherFront).update();
        http.perform(
                get("/api/v1/nonconformities/" + finding + "/evidence/" + correctionEvidence)
                    .with(
                        jwt()
                            .jwt(token -> token.subject("correction-outsider"))
                            .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
            .andExpect(status().isForbidden());
        http.perform(
                get("/api/v1/nonconformities/"
                        + UUID.randomUUID()
                        + "/evidence/"
                        + correctionEvidence)
                    .with(photoReader))
            .andExpect(status().isNotFound());
      }

      if (attempt == 1) {
        UUID followOrder = UUID.randomUUID(), followRevision = UUID.randomUUID();
        create(followOrder);
        http.perform(
                post("/api/v1/service-orders/" + followOrder + "/revisions")
                    .with(writer)
                    .contentType("application/json")
                    .content(
                        "{\"id\":\""
                            + followRevision
                            + "\",\"checklistVersionId\":\""
                            + version
                            + "\"}"))
            .andExpect(status().isOk());
        http.perform(
                post("/api/v1/service-orders/revisions/" + followRevision + "/answers")
                    .with(writer)
                    .contentType("application/json")
                    .content(
                        "{\"expectedVersion\":1,\"responses\":[{\"itemId\":\""
                            + item
                            + "\",\"condition\":\"CONFORMING\",\"observation\":\"Reinspeção"
                            + " conforme\"}]}"))
            .andExpect(status().isOk());
        http.perform(
                post("/api/v1/service-orders/revisions/" + followRevision + "/seal")
                    .with(writer)
                    .contentType("application/json")
                    .content("{\"expectedVersion\":2,\"findings\":[]}"))
            .andExpect(status().isOk());
        String followHash =
            jdbc.sql("select sha256 from revisao_ordem_servico where id=?")
                .param(followRevision)
                .query(String.class)
                .single();
        http.perform(
                post("/api/v1/service-orders/revisions/" + followRevision + "/confirmations")
                    .with(writer)
                    .contentType("application/json")
                    .content("{\"hash\":\"" + followHash + "\",\"intention\":\"Confirmo\"}"))
            .andExpect(status().isOk());
        http.perform(
                post("/api/v1/service-orders/" + followOrder + "/start")
                    .with(writer)
                    .contentType("application/json")
                    .content("{\"expectedVersion\":1}"))
            .andExpect(status().isOk());
        http.perform(
                post("/api/v1/service-orders/" + followOrder + "/complete")
                    .with(writer)
                    .contentType("application/json")
                    .content("{\"expectedVersion\":2}"))
            .andExpect(status().isOk());
        http.perform(get("/api/v1/nonconformities/" + finding).with(photoReader))
            .andExpect(jsonPath("$.situacao").value("AWAITING_REVIEW"));
        http.perform(
                post("/api/v1/nonconformities/" + finding + "/reinspections")
                    .with(supervisor)
                    .contentType("application/json")
                    .content(
                        "{\"expectedVersion\":"
                            + (base + 1)
                            + ",\"revisionId\":\""
                            + corrected
                            + "\"}"))
            .andExpect(status().isUnprocessableEntity());
        http.perform(
                get("/api/v1/nonconformities/" + finding + "/reinspection-candidates")
                    .with(
                        jwt()
                            .jwt(t -> t.subject("other"))
                            .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].revisionId").value(followRevision.toString()));
        http.perform(
                post("/api/v1/nonconformities/" + finding + "/reinspections")
                    .with(writer)
                    .contentType("application/json")
                    .content(
                        "{\"expectedVersion\":"
                            + (base + 1)
                            + ",\"revisionId\":\""
                            + followRevision
                            + "\"}"))
            .andExpect(status().isForbidden());
        assertThrows(
            org.springframework.dao.DataAccessException.class,
            () ->
                jdbc.sql(
                        """
                        insert into reinspecao_nc select gen_random_uuid(),?,a.id,?,now() from resposta_ordem_servico a where a.revisao_id=?
                        """)
                    .params(finding, otherActor, corrected)
                    .update());
        for (int replay = 0; replay < 2; replay++)
          http.perform(
                  post("/api/v1/nonconformities/" + finding + "/reinspections")
                      .with(supervisor)
                      .contentType("application/json")
                      .content(
                          "{\"expectedVersion\":"
                              + (base + 1)
                              + ",\"revisionId\":\""
                              + followRevision
                              + "\"}"))
              .andExpect(status().isOk())
              .andExpect(jsonPath("$.situacao").value("AWAITING_REVIEW"))
              .andExpect(jsonPath("$.reinspections.length()").value(1));
        assertThrows(
            org.springframework.dao.DataAccessException.class,
            () ->
                jdbc.sql("update reinspecao_nc set vinculada_em=now() where nao_conformidade_id=?")
                    .param(finding)
                    .update());
      }
      UUID cycle =
          jdbc.sql("select id from ciclo_tratamento where encerrado_em is null")
              .query(UUID.class)
              .single();
      http.perform(get("/api/v1/nonconformities/" + finding).with(photoReader))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.equipmentId").value(equipment.toString()))
          .andExpect(jsonPath("$.sourceRevisionId").value(revision.toString()))
          .andExpect(jsonPath("$.currentRevisionId").value(corrected.toString()))
          .andExpect(jsonPath("$.orderId").value(order.toString()))
          .andExpect(jsonPath("$.actionDescription").value("Troca da vedação"))
          .andExpect(jsonPath("$.cycles.length()").value(attempt + 1))
          .andExpect(jsonPath("$.cycles[" + attempt + "].id").value(cycle.toString()))
          .andExpect(
              jsonPath("$.cycles[" + attempt + "].actions[0].description")
                  .value("Troca da vedação"))
          .andExpect(
              jsonPath("$.cycles[" + attempt + "].actions[0].executorId").value(actor.toString()))
          .andExpect(jsonPath("$.history").isArray())
          .andExpect(jsonPath("$.cycleId").value(cycle.toString()));
      http.perform(
              get("/api/v1/nonconformities")
                  .with(photoReader)
                  .param("workFrontId", front.toString())
                  .param("responsibleId", actor.toString())
                  .param("status", "AWAITING_REVIEW")
                  .param("limit", "1")
                  .param("offset", "0"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$[0].id").value(finding.toString()))
          .andExpect(jsonPath("$[0].cycleId").value(cycle.toString()));
      http.perform(
              get("/api/v1/nonconformities")
                  .with(photoReader)
                  .param("workFrontId", otherFront.toString()))
          .andExpect(status().isForbidden());
      http.perform(
              get("/api/v1/nonconformities")
                  .with(photoReader)
                  .param("workFrontId", front.toString())
                  .param("offset", "1"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$").isEmpty());
      http.perform(
              get("/api/v1/nonconformities")
                  .with(photoReader)
                  .param("workFrontId", front.toString())
                  .param("responsibleId", otherActor.toString()))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$").isEmpty());
      http.perform(
              get("/api/v1/nonconformities")
                  .with(photoReader)
                  .param("workFrontId", front.toString())
                  .param("status", "COMPLETED"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$").isEmpty());
      http.perform(
              get("/api/v1/nonconformities")
                  .with(photoReader)
                  .param("workFrontId", front.toString())
                  .param("q", "Vazamento")
                  .param("equipmentId", equipment.toString())
                  .param("severity", "HIGH"))
          .andExpect(status().isOk())
          .andExpect(header().string("X-Total-Count", "1"))
          .andExpect(jsonPath("$[0].id").value(finding.toString()));
      http.perform(
              get("/api/v1/nonconformities")
                  .with(photoReader)
                  .param("workFrontId", front.toString())
                  .param("q", "%"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$").isEmpty());
      http.perform(
              get("/api/v1/nonconformities")
                  .with(photoReader)
                  .param("workFrontId", front.toString())
                  .param("severity", "LOW"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$").isEmpty());
      http.perform(
              get("/api/v1/nonconformities")
                  .with(photoReader)
                  .param("workFrontId", front.toString())
                  .param("to", "2000-01-01T00:00:00Z"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$").isEmpty());
      if (attempt == 0) {
        jdbc.sql(
                """
                insert into nao_conformidade
                select gen_random_uuid(),resposta_origem_id,componente_id,tipo_defeito_id,
                  'Outra NC para paginação',criticidade,'OPEN',null,null,aberta_em,null,1
                from nao_conformidade cross join generate_series(1,104) where id=?
                """)
            .param(finding)
            .update();
        http.perform(
                get("/api/v1/nonconformities")
                    .with(photoReader)
                    .param("workFrontId", front.toString())
                    .param("limit", "100"))
            .andExpect(status().isOk())
            .andExpect(header().string("X-Total-Count", "105"))
            .andExpect(header().string("X-Has-Next", "true"))
            .andExpect(jsonPath("$.length()").value(100));
        http.perform(
                get("/api/v1/nonconformities")
                    .with(photoReader)
                    .param("workFrontId", front.toString())
                    .param("limit", "100")
                    .param("offset", "100"))
            .andExpect(status().isOk())
            .andExpect(header().string("X-Total-Count", "105"))
            .andExpect(header().string("X-Has-Next", "false"))
            .andExpect(jsonPath("$.length()").value(5));
        http.perform(
                get("/api/v1/nonconformities")
                    .with(photoReader)
                    .param("workFrontId", front.toString())
                    .param("q", "Outra NC"))
            .andExpect(status().isOk())
            .andExpect(header().string("X-Total-Count", "104"));
        http.perform(
                get("/api/v1/service-orders/occurrences")
                    .with(photoReader)
                    .param("workFrontId", front.toString())
                    .param("limit", "1")
                    .param("q", "Vazamento"))
            .andExpect(status().isOk())
            .andExpect(header().string("X-Total-Count", "2"))
            .andExpect(header().string("X-Has-Next", "true"))
            .andExpect(jsonPath("$[0].nonconformityId").value(finding.toString()));
        http.perform(
                get("/api/v1/service-orders/occurrences")
                    .with(photoReader)
                    .param("workFrontId", front.toString())
                    .param("limit", "1")
                    .param("offset", "1"))
            .andExpect(status().isOk())
            .andExpect(header().string("X-Has-Next", "false"))
            .andExpect(jsonPath("$.length()").value(1));
        http.perform(
                get("/api/v1/service-orders/occurrences")
                    .with(photoReader)
                    .param("workFrontId", otherFront.toString()))
            .andExpect(status().isForbidden());
        http.perform(
                get("/api/v1/service-orders/occurrences")
                    .with(photoReader)
                    .param("workFrontId", front.toString())
                    .param("q", "%"))
            .andExpect(status().isOk())
            .andExpect(header().string("X-Total-Count", "0"));
        jdbc.sql("delete from nao_conformidade where id<>?").param(finding).update();
      }
      assertThrows(
          org.springframework.dao.DataAccessException.class,
          () ->
              jdbc.sql(
                      "insert into validacao_correcao values(?,?,?,'APPROVED','Autoverificação"
                          + " indevida',now())")
                  .params(UUID.randomUUID(), cycle, actor)
                  .update());
      String review =
          "{\"expectedVersion\":"
              + jdbc.sql("select versao from nao_conformidade where id=?")
                  .param(finding)
                  .query(Long.class)
                  .single()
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
      http.perform(get("/api/v1/nonconformities/" + finding).with(photoReader))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.cycleId").value(org.hamcrest.Matchers.nullValue()));
      assertThrows(
          org.springframework.dao.DataAccessException.class,
          () ->
              jdbc.sql("update ciclo_tratamento set encerrado_em=null where id=?")
                  .param(cycle)
                  .update());
      previousCycle = cycle;
    }
    assertEquals(
        2L, jdbc.sql("select count(*) from validacao_correcao").query(Long.class).single());
    http.perform(get("/api/v1/nonconformities/" + finding).with(photoReader))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.cycles.length()").value(2))
        .andExpect(jsonPath("$.cycles[0].decision.result").value("REJECTED"))
        .andExpect(jsonPath("$.cycles[1].decision.result").value("APPROVED"))
        .andExpect(jsonPath("$.cycles[1].decision.verifierId").value(otherActor.toString()));
    String confirmedHash =
        jdbc.sql("select sha256 from revisao_ordem_servico where id=?")
            .param(corrected)
            .query(String.class)
            .single();
    http.perform(
            post("/api/v1/service-orders/revisions/" + corrected + "/confirmations")
                .with(writer)
                .contentType("application/json")
                .content(
                    "{\"hash\":\"" + confirmedHash + "\",\"intention\":\"Confirmo a inspeção\"}"))
        .andExpect(status().isOk());
    http.perform(
            post("/api/v1/service-orders/" + order + "/start")
                .with(writer)
                .contentType("application/json")
                .content("{\"expectedVersion\":1}"))
        .andExpect(status().isOk());
    http.perform(
            post("/api/v1/service-orders/" + order + "/complete")
                .with(writer)
                .contentType("application/json")
                .content("{\"expectedVersion\":2}"))
        .andExpect(status().isOk());
    http.perform(get("/api/v1/catalog/equipment/" + equipment + "/release").with(photoReader))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.state").value("UNRECORDED"));
    long equipmentVersion =
        jdbc.sql("select versao from equipamento where id=?")
            .param(equipment)
            .query(Long.class)
            .single();
    UUID releaseCommand = UUID.randomUUID();
    String releaseBody =
        "{\"id\":\""
            + releaseCommand
            + "\",\"expectedEquipmentVersion\":"
            + equipmentVersion
            + ",\"released\":true,\"reason\":\"Liberação avaliada após correção\"}";
    for (int retry = 0; retry < 2; retry++) {
      http.perform(
              post("/api/v1/service-orders/revisions/" + corrected + "/release-decisions")
                  .with(supervisor)
                  .contentType("application/json")
                  .content(releaseBody))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.id").value(releaseCommand.toString()))
          .andExpect(jsonPath("$.equipmentVersion").value(equipmentVersion + 1));
    }
    http.perform(get("/api/v1/catalog/equipment/" + equipment + "/release").with(photoReader))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.state").value("RELEASED"))
        .andExpect(jsonPath("$.history.total").value(1));
    // Novo fato impeditivo: a mesma identidade de NC evolui, sem duplicar sua população.
    jdbc.sql(
            "update nao_conformidade set situacao='OPEN',concluida_em=null,versao=versao+1 where"
                + " id=?")
        .param(finding)
        .update();
    http.perform(get("/api/v1/catalog/equipment/" + equipment + "/release").with(photoReader))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.state").value("BLOCKED"));
    http.perform(
            post("/api/v1/service-orders/revisions/" + corrected + "/release-decisions")
                .with(supervisor)
                .contentType("application/json")
                .content(
                    releaseBody
                        .replace(releaseCommand.toString(), UUID.randomUUID().toString())
                        .replace(
                            "\"expectedEquipmentVersion\":" + equipmentVersion,
                            "\"expectedEquipmentVersion\":" + (equipmentVersion + 1))))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("ACTIVE_HIGH_NONCONFORMITY"));
    jdbc.sql(
            "update nao_conformidade set situacao='COMPLETED',concluida_em=now(),versao=versao+1"
                + " where id=?")
        .param(finding)
        .update();
    http.perform(get("/api/v1/catalog/equipment/" + equipment + "/release").with(photoReader))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.state").value("BLOCKED"))
        .andExpect(jsonPath("$.reason").value("NEW_IMPEDIMENT"));
    http.perform(
            post("/api/v1/service-orders/revisions/" + corrected + "/release-decisions")
                .with(supervisor)
                .contentType("application/json")
                .content(
                    releaseBody
                        .replace(releaseCommand.toString(), UUID.randomUUID().toString())
                        .replace(
                            "\"expectedEquipmentVersion\":" + equipmentVersion,
                            "\"expectedEquipmentVersion\":" + (equipmentVersion + 1))))
        .andExpect(status().isOk());
    http.perform(get("/api/v1/catalog/equipment/" + equipment + "/release").with(photoReader))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.state").value("RELEASED"))
        .andExpect(jsonPath("$.history.total").value(2));
    assertThrows(
        org.springframework.dao.DataAccessException.class,
        () ->
            jdbc.sql(
                    "update liberacao_equipamento set motivo='Reescrita indevida' where"
                        + " equipamento_id=?")
                .param(equipment)
                .update());
    jdbc.sql(
            "update nao_conformidade set situacao='OPEN',concluida_em=null,versao=versao+1 where"
                + " id=?")
        .param(finding)
        .update();
    var forbiddenRelease =
        assertThrows(
            org.springframework.dao.DataAccessException.class,
            () ->
                jdbc.sql(
                        """
                        insert into liberacao_equipamento select gen_random_uuid(),equipamento_id,revisao_id,ator_id,frente_trabalho_id,
                          versao_equipamento,true,motivo,decidido_em,substitui_id,base_impedimentos
                        from liberacao_equipamento where equipamento_id=? order by versao_equipamento desc limit 1
                        """)
                    .param(equipment)
                    .update());
    assertTrue(
        forbiddenRelease.getMostSpecificCause().getMessage().contains("NC alta/crítica ativa"));
    jdbc.sql(
            "update nao_conformidade set situacao='COMPLETED',concluida_em=now(),versao=versao+1"
                + " where id=?")
        .param(finding)
        .update();
    var forgedSnapshot =
        assertThrows(
            org.springframework.dao.DataAccessException.class,
            () ->
                jdbc.sql(
                        """
                        insert into liberacao_equipamento select gen_random_uuid(),equipamento_id,revisao_id,ator_id,frente_trabalho_id,
                          versao_equipamento,true,motivo,decidido_em,substitui_id,'{"version":1,"facts":{}}'::jsonb
                        from liberacao_equipamento where equipamento_id=? order by versao_equipamento desc limit 1
                        """)
                    .param(equipment)
                    .update());
    assertTrue(
        forgedSnapshot
            .getMostSpecificCause()
            .getMessage()
            .contains("Snapshot de impedimentos divergente"));
    http.perform(
            post("/api/v1/service-orders/revisions/" + corrected + "/release-decisions")
                .with(writer)
                .contentType("application/json")
                .content(releaseBody))
        .andExpect(status().isForbidden());
    var readyRelease = new java.util.concurrent.CountDownLatch(2);
    var startRelease = new java.util.concurrent.CountDownLatch(1);
    try (var workers = java.util.concurrent.Executors.newFixedThreadPool(2)) {
      java.util.concurrent.Callable<Integer> decide =
          () -> {
            readyRelease.countDown();
            assertTrue(startRelease.await(10, java.util.concurrent.TimeUnit.SECONDS));
            return http.perform(
                    post("/api/v1/service-orders/revisions/" + corrected + "/release-decisions")
                        .with(supervisor)
                        .contentType("application/json")
                        .content(
                            releaseBody
                                .replace(releaseCommand.toString(), UUID.randomUUID().toString())
                                .replace(
                                    "\"expectedEquipmentVersion\":" + equipmentVersion,
                                    "\"expectedEquipmentVersion\":" + (equipmentVersion + 2))))
                .andReturn()
                .getResponse()
                .getStatus();
          };
      var first = workers.submit(decide);
      var second = workers.submit(decide);
      assertTrue(readyRelease.await(10, java.util.concurrent.TimeUnit.SECONDS));
      startRelease.countDown();
      assertEquals(
          java.util.Set.of(200, 409),
          java.util.Set.of(
              first.get(20, java.util.concurrent.TimeUnit.SECONDS),
              second.get(20, java.util.concurrent.TimeUnit.SECONDS)));
    } finally {
      startRelease.countDown();
    }
    http.perform(get("/api/v1/catalog/equipment/" + equipment + "/release").with(photoReader))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.history.total").value(3));
    var fleetManager =
        jwt()
            .jwt(t -> t.subject("other"))
            .authorities(new SimpleGrantedAuthority("SCOPE_catalog:write"));
    http.perform(
            post("/api/v1/catalog/equipment/" + equipment + "/deactivate")
                .with(fleetManager)
                .contentType("application/json")
                .content(
                    "{\"expectedVersion\":"
                        + (equipmentVersion + 3)
                        + ",\"reason\":\"Baixa temporária\"}"))
        .andExpect(status().isOk());
    http.perform(get("/api/v1/catalog/equipment/" + equipment + "/release").with(photoReader))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.reason").value("EQUIPMENT_INACTIVE"));
    http.perform(
            post("/api/v1/catalog/equipment/" + equipment + "/reactivate")
                .with(fleetManager)
                .contentType("application/json")
                .content(
                    "{\"expectedVersion\":"
                        + (equipmentVersion + 4)
                        + ",\"reason\":\"Retorno cadastral\"}"))
        .andExpect(status().isOk());
    http.perform(get("/api/v1/catalog/equipment/" + equipment + "/release").with(photoReader))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.state").value("BLOCKED"))
        .andExpect(jsonPath("$.reason").value("REACTIVATION_REQUIRES_DECISION"));
    http.perform(
            post("/api/v1/catalog/equipment/" + equipment + "/transfer")
                .with(fleetManager)
                .contentType("application/json")
                .content(
                    "{\"expectedVersion\":"
                        + (equipmentVersion + 5)
                        + ",\"workFrontId\":\""
                        + otherFront
                        + "\",\"reason\":\"Transferência após tratamento\"}"))
        .andExpect(status().isOk());
    http.perform(get("/api/v1/catalog/equipment/" + equipment + "/release").with(photoReader))
        .andExpect(status().isForbidden());
    http.perform(
            get("/api/v1/catalog/equipment/" + equipment + "/release")
                .with(
                    jwt()
                        .jwt(t -> t.subject("correction-outsider"))
                        .authorities(new SimpleGrantedAuthority("SCOPE_orders:read"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.restrictedHistory").value(true))
        .andExpect(jsonPath("$.latestDecision").value(org.hamcrest.Matchers.nullValue()))
        .andExpect(jsonPath("$.history.total").value(0))
        .andExpect(jsonPath("$.history.items").isEmpty());
    http.perform(get("/api/v1/nonconformities/" + finding).with(photoReader))
        .andExpect(status().isOk());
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
        .andExpect(jsonPath("$.completedOrders").value(2))
        .andExpect(jsonPath("$.ordersWithNonconformities").value(1))
        .andExpect(jsonPath("$.cohortSize").value(1))
        .andExpect(jsonPath("$.cohortCompleted").value(1))
        .andExpect(jsonPath("$.conformityRatio").value(0.5));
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
        .andExpect(jsonPath("$.paths['/api/v1/nonconformities/{id}/evidence/{evidenceId}'].get.responses['200'].content['image/png'].schema.format").value("binary"))
        .andExpect(jsonPath("$.paths['/api/v1/sync/operations'].post").exists())
        .andExpect(jsonPath("$.paths['/api/v1/indicators'].get").exists())
        .andExpect(jsonPath("$.paths['/api/v1/service-orders'].post.parameters").doesNotExist());
    String specification =
        http.perform(get("/v3/api-docs")).andReturn().getResponse().getContentAsString();
    var paths = json.readTree(specification).get("paths");
    mappings
        .getHandlerMethods()
        .forEach((mapping, handler) -> {
          if (!handler.getBeanType().getPackageName().startsWith("com.asagitech.management"))
            return;
          mapping
              .getPatternValues()
              .forEach(path -> {
                String documented = path.replace("{kind:components|defect-types}", "{kind}");
                assertTrue(paths.has(documented), "Rota não documentada: " + path);
                mapping
                    .getMethodsCondition()
                    .getMethods()
                    .forEach(method -> {
                      var operation =
                          paths
                              .get(documented)
                              .get(method.name().toLowerCase(java.util.Locale.ROOT));
                      assertNotNull(operation, "Operação não documentada: " + method + " " + path);
                      assertTrue(operation.has("summary"), "Operação sem resumo: " + path);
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
