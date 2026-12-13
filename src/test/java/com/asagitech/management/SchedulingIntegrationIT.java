package com.asagitech.management;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.*;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("mvp-no-auth")
class SchedulingIntegrationIT {

  static final EmbeddedPostgres DATABASE;

  static {
    try {
      DATABASE = EmbeddedPostgres.builder().start();
    } catch (IOException error) {
      throw new ExceptionInInitializerError(error);
    }
  }

  @DynamicPropertySource
  static void database(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", () -> DATABASE.getJdbcUrl("postgres", "postgres"));
    registry.add("spring.datasource.username", () -> "postgres");
    registry.add("spring.datasource.password", () -> "");
  }

  @Autowired MockMvc http;

  @Autowired JdbcClient jdbc;

  @Autowired tools.jackson.databind.ObjectMapper json;

  @Autowired com.asagitech.management.notifications.application.NotificationInbox inbox;

  final UUID manager = new UUID(0, 801), technician = new UUID(0, 802), other = new UUID(0, 803);
  final UUID front = new UUID(0, 804), equipment = new UUID(0, 805), second = new UUID(0, 806);

  @BeforeEach
  void seed() {
    jdbc.sql("truncate usuario,frente_trabalho,fabricante,categoria_equipamento cascade").update();
    jdbc.sql(
            "insert into usuario values (?, 'manager', 'Gestor', true),(?, 'technician', 'Técnico',"
                + " true),(?, 'other', 'Outro técnico', true)")
        .params(manager, technician, other)
        .update();
    jdbc.sql(
            "insert into usuario_perfil_operacional values"
                + " (?,'administrador'),(?,'tecnico'),(?,'tecnico')")
        .params(manager, technician, other)
        .update();
    jdbc.sql("insert into frente_trabalho values (?,'F','Frente')").param(front).update();
    jdbc.sql("insert into usuario_frente values (?,?),(?,?),(?,?)")
        .params(manager, front, technician, front, other, front)
        .update();
    var maker = new UUID(0, 807);
    var category = new UUID(0, 808);
    var model = new UUID(0, 809);
    jdbc.sql("insert into fabricante values (?,'Fabricante')").param(maker).update();
    jdbc.sql("insert into categoria_equipamento values (?,'Categoria')").param(category).update();
    jdbc.sql("insert into modelo_equipamento values (?,?,?,'Modelo')")
        .params(model, maker, category)
        .update();
    jdbc.sql(
            "insert into equipamento(id,modelo_id,frota,ativo) values"
                + " (?,?,'FL-1',true),(?,?,'FL-2',true)")
        .params(equipment, model, second, model)
        .update();
    jdbc.sql("insert into lotacao_equipamento values (?,?,?,now(),null),(?,?,?,now(),null)")
        .params(new UUID(0, 810), equipment, front, new UUID(0, 811), second, front)
        .update();
  }

  @AfterAll
  static void close() throws IOException {
    DATABASE.close();
  }

  void reserve(
      UUID id, UUID machine, UUID responsible, String start, String end, int expectedStatus)
      throws Exception {
    http.perform(
            post("/api/v1/schedule")
                .header("X-Actor-Id", manager.toString())
                .contentType("application/json")
                .content(
                    "{\"id\":\""
                        + id
                        + "\",\"equipmentId\":\""
                        + machine
                        + "\",\"responsibleId\":\""
                        + responsible
                        + "\",\"startsAt\":\""
                        + start
                        + "\",\"endsAt\":\""
                        + end
                        + "\"}"))
        .andExpect(status().is(expectedStatus));
  }

  @Test
  void refusesInspectorOverlapAcrossDifferentEquipmentButAllowsAdjacentIntervals()
      throws Exception {
    reserve(
        new UUID(0, 820),
        equipment,
        technician,
        "2026-12-14T10:00:00Z",
        "2026-12-14T11:00:00Z",
        200);
    reserve(
        new UUID(0, 821), second, technician, "2026-12-14T10:30:00Z", "2026-12-14T11:30:00Z", 409);
    reserve(
        new UUID(0, 822), second, technician, "2026-12-14T11:00:00Z", "2026-12-14T12:00:00Z", 200);
  }

  @Test
  void concurrentReservationsOfDifferentMachinesShareOneInspector() throws Exception {
    String command =
        """
        {"id":"%s","equipmentId":"%s","responsibleId":"%s",
         "startsAt":"2026-12-14T10:00:00Z","endsAt":"2026-12-14T11:00:00Z"}
        """;
    var statuses =
        competingCommands(
            "/api/v1/schedule",
            command.formatted(new UUID(0, 901), equipment, technician),
            command.formatted(new UUID(0, 902), second, technician));
    org.junit.jupiter.api.Assertions.assertEquals(List.of(200, 409), statuses);
    http.perform(
            get("/api/v1/schedule")
                .header("X-Actor-Id", technician.toString())
                .param("workFrontId", front.toString())
                .param("from", "2026-12-14T00:00:00Z")
                .param("to", "2026-12-15T00:00:00Z"))
        .andExpect(jsonPath("$.length()").value(1));
  }

  @Test
  void concurrentEditsKeepOneVersionAndAllowVersionedUndo() throws Exception {
    UUID id = new UUID(0, 903);
    reserve(id, equipment, technician, "2026-12-14T10:00:00Z", "2026-12-14T11:00:00Z", 200);
    String path = "/api/v1/schedule/" + id;
    String command =
        """
        {"expectedVersion":1,"responsibleId":"%s","startsAt":"2026-12-15T11:00:00Z",
         "endsAt":"2026-12-15T12:00:00Z","reason":"Troca de turno",
         "execution":{"equipmentId":"%s","operator":"%s"}}
        """;
    var statuses =
        competingCommands(
            path + "/reschedule",
            command.formatted(other, second, "Ana"),
            command.formatted(other, second, "Bia"));
    org.junit.jupiter.api.Assertions.assertEquals(List.of(200, 409), statuses);
    String undo =
        """
        {"expectedVersion":2,"responsibleId":"%s","startsAt":"2026-12-14T10:00:00Z",
         "endsAt":"2026-12-14T11:00:00Z","reason":"Retomar turno original",
         "execution":{"equipmentId":"%s","operator":""}}
        """
            .formatted(technician, equipment);
    postAs(path + "/reschedule", manager, undo)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(3))
        .andExpect(jsonPath("$.equipmentId").value(equipment.toString()));
    http.perform(get(path + "/history").header("X-Actor-Id", manager.toString()))
        .andExpect(jsonPath("$.length()").value(3));
  }

  private List<Integer> competingCommands(String path, String left, String right) throws Exception {
    var start = new CyclicBarrier(2);
    try (var workers = Executors.newFixedThreadPool(2)) {
      java.util.function.Function<String, Callable<Integer>> submit =
          body ->
              () -> {
                start.await(10, TimeUnit.SECONDS);
                return postAs(path, manager, body).andReturn().getResponse().getStatus();
              };
      var first = workers.submit(submit.apply(left));
      var second = workers.submit(submit.apply(right));
      return java.util.stream.Stream.of(
              first.get(15, TimeUnit.SECONDS), second.get(15, TimeUnit.SECONDS))
          .sorted()
          .toList();
    }
  }

  @Test
  void cancellationNotificationsReachManagerAndRequesterOnceAfterReplay() throws Exception {
    UUID id = new UUID(0, 911);
    UUID request = new UUID(0, 912);
    reserve(id, equipment, technician, "2026-12-14T10:00:00Z", "2026-12-14T11:00:00Z", 200);
    String path = "/api/v1/schedule/" + id + "/cancellation-requests";
    postAs(
            path,
            technician,
            """
            {"id":"%s","expectedVersion":1,"reason":"Sem transporte"}
            """
                .formatted(request))
        .andExpect(status().isOk());
    postAs(
            path + "/" + request + "/decision",
            manager,
            """
            {"expectedVersion":2,"approved":false,"reason":"Transporte disponível"}
            """)
        .andExpect(status().isOk());
    var pending =
        jdbc.sql(
                "select conteudo::text from evento_saida where agregado_id=? order by"
                    + " versao_agregado")
            .param(id)
            .query(String.class)
            .list();
    org.junit.jupiter.api.Assertions.assertEquals(3, pending.size());
    var listener =
        new com.asagitech.management.notifications.adapters.in.kafka.NotificationListener(
            inbox, json);
    pending.forEach(event -> {
      listener.receive(event);
      listener.receive(event);
    });
    http.perform(get("/api/v1/notifications").header("X-Actor-Id", manager.toString()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].scheduleId").value(id.toString()))
        .andExpect(jsonPath("$[0].type").value("SCHEDULE_CANCELLATION_REQUESTED"));
    var technicianInbox =
        http.perform(get("/api/v1/notifications").header("X-Actor-Id", technician.toString()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(2))
            .andExpect(
                jsonPath("$[?(@.type=='SCHEDULE_CANCELLATION_REJECTED')].reason")
                    .value("Transporte disponível"))
            .andReturn()
            .getResponse()
            .getContentAsString();
    var notification = json.readTree(technicianInbox).get(0).get("id").asString();
    postAs("/api/v1/notifications/" + notification + "/read", other, "{}")
        .andExpect(status().isNotFound());
    postAs("/api/v1/notifications/" + notification + "/read", technician, "{}")
        .andExpect(status().isOk());
  }

  @Test
  void reschedulesEquipmentAndOperatorWithVersionedHistory() throws Exception {
    UUID id = new UUID(0, 847);
    reserve(id, equipment, technician, "2026-12-14T10:00:00Z", "2026-12-14T11:00:00Z", 200);
    String path = "/api/v1/schedule/" + id;
    String command =
        """
        {"expectedVersion":1,"responsibleId":"%s","startsAt":"2026-12-15T11:00:00Z",
         "endsAt":"2026-12-15T12:00:00Z","reason":"Substituição de equipamento",
         "execution":{"equipmentId":"%s","checklistVersionId":null,"operator":"Operador B"}}
        """
            .formatted(other, second);
    for (int attempt = 0; attempt < 2; attempt++) {
      postAs(path + "/reschedule", manager, command)
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.equipmentId").value(second.toString()))
          .andExpect(jsonPath("$.context.operator").value("Operador B"))
          .andExpect(jsonPath("$.version").value(2));
    }
    postAs(path + "/reschedule", manager, command.replace("Operador B", "Operador C"))
        .andExpect(status().isConflict());
    http.perform(get(path + "/history").header("X-Actor-Id", manager.toString()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[?(@.version==1)].snapshot.equipmentId").value(equipment.toString()))
        .andExpect(jsonPath("$[?(@.version==2)].snapshot.equipmentId").value(second.toString()))
        .andExpect(jsonPath("$[?(@.version==2)].snapshot.operator").value("Operador B"));
  }

  @Test
  void reschedulesWithSameIdentityAndPreservesAuditOnReplay() throws Exception {
    var id = new UUID(0, 830);
    reserve(id, equipment, technician, "2026-12-14T10:00:00Z", "2026-12-14T11:00:00Z", 200);
    for (int attempt = 0; attempt < 2; attempt++) {
      http.perform(
              post("/api/v1/schedule/" + id + "/reschedule")
                  .header("X-Actor-Id", manager.toString())
                  .contentType("application/json")
                  .content(
                      "{\"expectedVersion\":1,\"responsibleId\":\""
                          + other
                          + "\",\"startsAt\":\"2026-12-15T10:00:00Z\",\"endsAt\":\"2026-12-15T11:00:00Z\",\"reason\":\"Disponibilidade"
                          + " da equipe\"}"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.id").value(id.toString()))
          .andExpect(jsonPath("$.version").value(2))
          .andExpect(jsonPath("$.responsibleId").value(other.toString()));
    }
    http.perform(
            get("/api/v1/schedule/" + id + "/history").header("X-Actor-Id", manager.toString()))
        .andExpect(status().isOk())
        .andExpect(
            jsonPath("$[?(@.action=='RESCHEDULED')].reason").value("Disponibilidade da equipe"));
  }

  @Test
  void technicianRequestsCancellationAndManagerDecidesWithoutCancellingInAdvance()
      throws Exception {
    var id = new UUID(0, 840);
    var request = new UUID(0, 841);
    reserve(id, equipment, technician, "2026-12-14T10:00:00Z", "2026-12-14T11:00:00Z", 200);
    http.perform(
            post("/api/v1/schedule/" + id + "/cancellation-requests")
                .header("X-Actor-Id", technician.toString())
                .contentType("application/json")
                .content(
                    "{\"id\":\""
                        + request
                        + "\",\"expectedVersion\":1,\"reason\":\"Impossibilidade de"
                        + " deslocamento\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("RESERVED"))
        .andExpect(jsonPath("$.cancellationRequest.state").value("PENDING"));
    http.perform(
            post("/api/v1/schedule/" + id + "/cancel")
                .header("X-Actor-Id", technician.toString())
                .contentType("application/json")
                .content("{\"expectedVersion\":2,\"reason\":\"Cancelar diretamente\"}"))
        .andExpect(status().isForbidden());
    for (int attempt = 0; attempt < 2; attempt++) {
      http.perform(
              post("/api/v1/schedule/" + id + "/cancellation-requests/" + request + "/decision")
                  .header("X-Actor-Id", manager.toString())
                  .contentType("application/json")
                  .content(
                      "{\"expectedVersion\":2,\"approved\":true,\"reason\":\"Cancelamento"
                          + " autorizado\"}"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.status").value("CANCELLED"))
          .andExpect(jsonPath("$.cancellationRequest.state").value("APPROVED"));
    }
  }

  @Test
  void preservesChecklistAndOperatorAndPersonalAgendaUsesResponsibleUuid() throws Exception {
    var template = new UUID(0, 850);
    var version = new UUID(0, 851);
    jdbc.sql("insert into modelo_checklist values (?,'Pré-uso',?)")
        .params(template, new UUID(0, 808))
        .update();
    jdbc.sql(
            "insert into versao_checklist(id,modelo_checklist_id,numero,situacao) values"
                + " (?,?,1,'DRAFT')")
        .params(version, template)
        .update();
    jdbc.sql("insert into grupo_checklist values (?,?,'Geral',1)")
        .params(new UUID(0, 854), version)
        .update();
    jdbc.sql(
            "insert into item_checklist values (?,?,'01','Verificação"
                + " geral',1,true,true,false,false)")
        .params(new UUID(0, 855), new UUID(0, 854))
        .update();
    jdbc.sql("update versao_checklist set situacao='PUBLISHED' where id=?").param(version).update();
    var id = new UUID(0, 852);
    http.perform(
            post("/api/v1/schedule")
                .header("X-Actor-Id", manager.toString())
                .contentType("application/json")
                .content(
                    "{\"id\":\""
                        + id
                        + "\",\"equipmentId\":\""
                        + equipment
                        + "\",\"responsibleId\":\""
                        + technician
                        + "\",\"startsAt\":\"2026-12-14T10:00:00Z\",\"endsAt\":\"2026-12-14T11:00:00Z\",\"checklistVersionId\":\""
                        + version
                        + "\",\"operator\":\"Operador da máquina\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.context.checklistVersionId").value(version.toString()))
        .andExpect(jsonPath("$.context.operator").value("Operador da máquina"));
    reserve(new UUID(0, 853), second, other, "2026-12-14T10:00:00Z", "2026-12-14T11:00:00Z", 200);
    http.perform(
            get("/api/v1/schedule")
                .header("X-Actor-Id", technician.toString())
                .param("workFrontId", front.toString())
                .param("from", "2026-12-14T00:00:00Z")
                .param("to", "2026-12-15T00:00:00Z"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].id").value(id.toString()));
    http.perform(
            get("/api/v1/schedule/" + new UUID(0, 853)).header("X-Actor-Id", technician.toString()))
        .andExpect(status().isForbidden());
  }

  @Test
  void technicalInspectionScopeIsAppliedBeforePaginationAndToDetails() throws Exception {
    var own = new UUID(0, 860);
    var foreign = new UUID(0, 861);
    for (var entry : java.util.Map.of(own, technician, foreign, other).entrySet()) {
      http.perform(
              post("/api/v1/service-orders")
                  .header("X-Actor-Id", entry.getValue().toString())
                  .contentType("application/json")
                  .content(
                      "{\"id\":\"" + entry.getKey() + "\",\"equipmentId\":\"" + equipment + "\"}"))
          .andExpect(status().isOk());
    }
    http.perform(
            get("/api/v1/service-orders")
                .header("X-Actor-Id", technician.toString())
                .param("workFrontId", front.toString())
                .param("limit", "1"))
        .andExpect(status().isOk())
        .andExpect(header().string("X-Total-Count", "1"))
        .andExpect(jsonPath("$[0].id").value(own.toString()));
    http.perform(
            get("/api/v1/service-orders/" + foreign).header("X-Actor-Id", technician.toString()))
        .andExpect(status().isForbidden());
  }

  @Test
  void technicalScopeAlsoProtectsEvidenceAndPdfWithinSameFront() throws Exception {
    var order = new UUID(0, 870);
    var template = new UUID(0, 871);
    var version = new UUID(0, 872);
    var group = new UUID(0, 873);
    var item = new UUID(0, 874);
    var revision = new UUID(0, 875);
    var evidence = new UUID(0, 876);
    postAs(
            "/api/v1/catalog/checklists",
            technician,
            "{\"modelId\":\""
                + template
                + "\",\"versionId\":\""
                + version
                + "\",\"categoryId\":\""
                + new UUID(0, 808)
                + "\",\"name\":\"Rotina\",\"groups\":[{\"id\":\""
                + group
                + "\",\"title\":\"Geral\",\"items\":[{\"id\":\""
                + item
                + "\",\"code\":\"01\",\"description\":\"Estado\",\"required\":true,\"allowsNotApplicable\":false,\"observationRequired\":false,\"evidenceRequired\":false}]}]}")
        .andExpect(status().isOk());
    postAs(
            "/api/v1/service-orders",
            other,
            "{\"id\":\"" + order + "\",\"equipmentId\":\"" + equipment + "\"}")
        .andExpect(status().isOk());
    postAs(
            "/api/v1/service-orders/" + order + "/revisions",
            other,
            "{\"id\":\"" + revision + "\",\"checklistVersionId\":\"" + version + "\"}")
        .andExpect(status().isOk());
    postAs(
            "/api/v1/service-orders/revisions/" + revision + "/answers",
            other,
            "{\"expectedVersion\":1,\"responses\":[{\"itemId\":\""
                + item
                + "\",\"condition\":\"CONFORMING\",\"observation\":\"Conferido\"}]}")
        .andExpect(status().isOk());
    var pixels = new java.awt.image.BufferedImage(2, 2, java.awt.image.BufferedImage.TYPE_INT_RGB);
    var bytes = new java.io.ByteArrayOutputStream();
    javax.imageio.ImageIO.write(pixels, "png", bytes);
    http.perform(
            multipart(
                    "/api/v1/service-orders/revisions/" + revision + "/items/" + item + "/evidence")
                .file(
                    new org.springframework.mock.web.MockMultipartFile(
                        "file", "estado.png", "image/png", bytes.toByteArray()))
                .param("id", evidence.toString())
                .param("expectedVersion", "2")
                .header("X-Actor-Id", other.toString()))
        .andExpect(status().isOk());
    var seal =
        postAs(
                "/api/v1/service-orders/revisions/" + revision + "/seal",
                other,
                "{\"expectedVersion\":3,\"findings\":[]}")
            .andExpect(status().isOk())
            .andReturn();
    var hash = json.readTree(seal.getResponse().getContentAsString()).path("hash").asString();
    postAs(
            "/api/v1/service-orders/revisions/" + revision + "/confirmations",
            other,
            "{\"hash\":\"" + hash + "\",\"intention\":\"Confirmo a inspeção\"}")
        .andExpect(status().isOk());
    var document =
        postAs("/api/v1/reports/revisions/" + revision, other, "{}")
            .andExpect(status().isOk())
            .andReturn();
    var report = json.readTree(document.getResponse().getContentAsString()).path("id").asString();
    http.perform(
            get("/api/v1/service-orders/evidence/" + evidence)
                .header("X-Actor-Id", technician.toString()))
        .andExpect(status().isForbidden());
    http.perform(
            get("/api/v1/reports/" + report + "/file").header("X-Actor-Id", technician.toString()))
        .andExpect(status().isForbidden());
  }

  @Test
  void undoCancellationIsANewVersionedCommandAndStillChecksOverlap() throws Exception {
    var id = new UUID(0, 845);
    reserve(id, equipment, technician, "2026-12-14T10:00:00Z", "2026-12-14T11:00:00Z", 200);
    postAs(
            "/api/v1/schedule/" + id + "/cancel",
            manager,
            "{\"expectedVersion\":1,\"reason\":\"Cancelamento por engano\"}")
        .andExpect(status().isOk());
    for (int attempt = 0; attempt < 2; attempt++) {
      postAs(
              "/api/v1/schedule/" + id + "/restore",
              manager,
              "{\"expectedVersion\":2,\"reason\":\"Reversão solicitada pelo gestor\"}")
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.status").value("RESERVED"))
          .andExpect(jsonPath("$.version").value(3));
    }
    postAs(
            "/api/v1/schedule/" + id + "/cancel",
            manager,
            "{\"expectedVersion\":3,\"reason\":\"Nova decisão\"}")
        .andExpect(status().isOk());
    reserve(
        new UUID(0, 846), second, technician, "2026-12-14T10:00:00Z", "2026-12-14T11:00:00Z", 200);
    postAs(
            "/api/v1/schedule/" + id + "/restore",
            manager,
            "{\"expectedVersion\":4,\"reason\":\"Conferir disponibilidade\"}")
        .andExpect(status().isConflict());
    http.perform(get("/api/v1/schedule/" + id).header("X-Actor-Id", manager.toString()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("CANCELLED"))
        .andExpect(jsonPath("$.version").value(4));
  }

  private org.springframework.test.web.servlet.ResultActions postAs(
      String path, UUID actor, String body) throws Exception {
    return http.perform(
        post(path)
            .header("X-Actor-Id", actor.toString())
            .contentType("application/json")
            .content(body));
  }
}
