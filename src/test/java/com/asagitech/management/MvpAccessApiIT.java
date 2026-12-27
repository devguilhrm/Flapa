package com.asagitech.management;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.util.UUID;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.*;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {"app.mvp.bootstrap.enabled=true", "app.http.allowed-origins=http://localhost:5173"})
@AutoConfigureMockMvc
@ActiveProfiles("mvp-no-auth")
class MvpAccessApiIT {
  static final EmbeddedPostgres DATABASE;
  static {
    try { DATABASE = EmbeddedPostgres.builder().start(); }
    catch (IOException error) { throw new ExceptionInInitializerError(error); }
  }
  @DynamicPropertySource
  static void database(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", () -> DATABASE.getJdbcUrl("postgres", "postgres"));
    registry.add("spring.datasource.username", () -> "postgres");
    registry.add("spring.datasource.password", () -> "");
  }
  @Autowired MockMvc http;
  @Autowired JdbcClient jdbc;
  @Autowired com.asagitech.management.access.adapters.out.persistence.MvpDirectoryBootstrap bootstrap;
  UUID actor;
  @Test void allowsConfiguredBrowserPreflightForActorAndMultipart() throws Exception {
    http.perform(options("/api/v1/service-orders/revisions/revision/items/item/evidence")
        .header("Origin", "http://localhost:5173")
        .header("Access-Control-Request-Method", "POST")
        .header("Access-Control-Request-Headers", "X-Actor-Id,Content-Type"))
        .andExpect(status().isOk())
        .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
  }
  @Test void exposesPaginationToConfiguredOriginAndRejectsUnknownOrigin() throws Exception {
    http.perform(get("/api/v1/catalog/work-fronts")
        .header("X-Actor-Id", actor.toString()).header("Origin", "http://localhost:5173"))
        .andExpect(status().isOk())
        .andExpect(header().string("Access-Control-Expose-Headers", org.hamcrest.Matchers.containsString("X-Total-Count")));
    http.perform(options("/api/v1/catalog/equipment")
        .header("Origin", "http://unknown.invalid")
        .header("Access-Control-Request-Method", "GET"))
        .andExpect(status().isForbidden());
  }
  @Test void openApiDescribesDeclaredActorInsteadOfBearer() throws Exception {
    http.perform(get("/v3/api-docs"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.components.securitySchemes.bearerAuth").doesNotExist())
        .andExpect(jsonPath("$.paths['/api/v1/service-orders'].post.parameters[0].name").value("X-Actor-Id"));
  }
  @Test void bootstrapProvidesAdministratorAndFront() throws Exception {
    bootstrap.run(null);
    bootstrap.run(null);
    http.perform(get("/api/v1/mvp/directory"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.users[?(@.role == 'administrador')].name").value("Gestor MVP"));
  }
  @Test void directoryIsAvailableBeforeSelectingActor() throws Exception {
    http.perform(get("/api/v1/mvp/directory"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.users[?(@.id == '" + actor + "')].role").value("tecnico"));
  }
  @Test void technicianCannotChangeFleetInTheirOwnFront() throws Exception {
    UUID front = UUID.fromString("00000000-0000-0000-0000-000000000503");
    UUID manager = UUID.fromString("00000000-0000-0000-0000-000000000501");
    UUID manufacturer = UUID.randomUUID(), category = UUID.randomUUID(), model = UUID.randomUUID();
    UUID equipment = UUID.randomUUID();
    jdbc.sql("insert into usuario_frente values(?,?)").params(actor, front).update();
    jdbc.sql("insert into fabricante values(?,?)").params(manufacturer, "Fabricante restrito").update();
    jdbc.sql("insert into categoria_equipamento values(?,?)").params(category, "Categoria restrita").update();
    jdbc.sql("insert into modelo_equipamento values(?,?,?,?)")
        .params(model, manufacturer, category, "Modelo restrito").update();
    String create = "{\"id\":\"" + equipment + "\",\"modelId\":\"" + model
        + "\",\"workFrontId\":\"" + front + "\",\"fleetNumber\":\"ROLE-" + equipment + "\"}";
    http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/catalog/equipment")
        .header("X-Actor-Id", actor.toString()).contentType("application/json").content(create))
        .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("MANAGER_REQUIRED"));
    http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/catalog/equipment")
        .header("X-Actor-Id", manager.toString()).contentType("application/json").content(create))
        .andExpect(status().isOk());
    for (String action : java.util.List.of("edit", "transfer", "deactivate", "reactivate")) {
      String command = "{\"expectedVersion\":1,\"modelId\":\"" + model
          + "\",\"workFrontId\":\"" + front + "\",\"fleetNumber\":\"ALTERADA\",\"reason\":\"Ajuste operacional\"}";
      http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(
          "/api/v1/catalog/equipment/" + equipment + "/" + action)
          .header("X-Actor-Id", actor.toString()).contentType("application/json").content(command))
          .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("MANAGER_REQUIRED"));
    }
    http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(
        "/api/v1/catalog/equipment/" + equipment + "/operational-state")
        .header("X-Actor-Id", actor.toString()).contentType("application/json")
        .content("""
            {"expectedVersion":1,"reason":"Alteração indevida","availability":"MAINTENANCE"}
            """))
        .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("MANAGER_REQUIRED"));
    for (String path : java.util.List.of("manufacturers", "categories", "models")) {
      String reference = "{\"id\":\"" + UUID.randomUUID() + "\",\"name\":\"Referência indevida\","
          + "\"manufacturerId\":\"" + manufacturer + "\",\"categoryId\":\"" + category + "\"}";
      http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(
          "/api/v1/catalog/" + path).header("X-Actor-Id", actor.toString())
          .contentType("application/json").content(reference))
          .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("MANAGER_REQUIRED"));
    }
    org.junit.jupiter.api.Assertions.assertEquals(1L,
        jdbc.sql("select versao from equipamento where id=?").param(equipment).query(Long.class).single());
  }

  @Test void technicianCannotAdministerUsersFrontsOrMemberships() throws Exception {
    for (String path : java.util.List.of("users", "work-fronts", "users/"+actor+"/work-fronts/00000000-0000-0000-0000-000000000503")) {
      http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/catalog/"+path)
          .header("X-Actor-Id",actor.toString()).contentType("application/json")
          .content("{\"id\":\""+UUID.randomUUID()+"\",\"name\":\"Cadastro indevido\",\"subject\":\"indev\",\"code\":\"IND\"}"))
          .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("MANAGER_REQUIRED"));
    }
  }

  @Test void managerCreatesFrontAndAssignedTechnicianWithSafeReplay() throws Exception {
    UUID manager=UUID.fromString("00000000-0000-0000-0000-000000000501"),front=UUID.randomUUID(),user=UUID.randomUUID();
    String frontBody="{\"id\":\""+front+"\",\"code\":\"F-"+front+"\",\"name\":\"Frente administrativa\"}";
    String userBody="{\"id\":\""+user+"\",\"subject\":\""+user+"\",\"name\":\"Técnico cadastrado\",\"role\":\"tecnico\",\"workFrontId\":\""+front+"\"}";
    for(int i=0;i<2;i++) {
      http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/catalog/work-fronts").header("X-Actor-Id",manager.toString()).contentType("application/json").content(frontBody)).andExpect(status().isOk());
      http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/catalog/users").header("X-Actor-Id",manager.toString()).contentType("application/json").content(userBody)).andExpect(status().isOk());
    }
    http.perform(get("/api/v1/catalog/users").param("workFrontId",front.toString()).header("X-Actor-Id",manager.toString()))
      .andExpect(status().isOk()).andExpect(jsonPath("$[?(@.id == '"+user+"')].name").value("Técnico cadastrado"));
    http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/catalog/users").header("X-Actor-Id",manager.toString()).contentType("application/json").content(userBody.replace("Técnico cadastrado","Outro conteúdo"))).andExpect(status().isConflict());
    org.junit.jupiter.api.Assertions.assertEquals(1L,jdbc.sql("select count(*) from usuario where id=?").param(user).query(Long.class).single());
  }
  @Test void existingFrontCannotBeClaimedThroughReplayAndInvalidAssignmentDoesNotCreateUser() throws Exception {
    UUID manager=UUID.fromString("00000000-0000-0000-0000-000000000501"),front=UUID.randomUUID(),user=UUID.randomUUID();
    String code="I-"+front;
    jdbc.sql("insert into frente_trabalho values(?,?,?)").params(front,code,"Frente isolada").update();
    http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/catalog/work-fronts").header("X-Actor-Id",manager.toString()).contentType("application/json").content("{\"id\":\""+front+"\",\"code\":\""+code+"\",\"name\":\"Frente isolada\"}"))
      .andExpect(status().isForbidden());
    http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/catalog/users").header("X-Actor-Id",manager.toString()).contentType("application/json").content("{\"id\":\""+user+"\",\"subject\":\""+user+"\",\"name\":\"Não deve existir\",\"workFrontId\":\""+front+"\"}"))
      .andExpect(status().isForbidden());
    org.junit.jupiter.api.Assertions.assertEquals(0L,jdbc.sql("select count(*) from usuario where id=?").param(user).query(Long.class).single());
    org.junit.jupiter.api.Assertions.assertEquals(0L,jdbc.sql("select count(*) from usuario_frente where usuario_id=? and frente_trabalho_id=?").params(manager,front).query(Long.class).single());
  }
  @Test void administrationValidatesFrontCodeCapacityBeforeWriting() throws Exception {
    http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/catalog/work-fronts")
      .header("X-Actor-Id","00000000-0000-0000-0000-000000000501").contentType("application/json")
      .content("{\"id\":\""+UUID.randomUUID()+"\",\"code\":\""+"A".repeat(41)+"\",\"name\":\"Capacidade\"}"))
      .andExpect(status().isUnprocessableEntity());
  }
  @BeforeEach void seed() {
    actor = UUID.randomUUID();
    jdbc.sql("insert into usuario values (?, ?, 'Técnico MVP', true)")
        .params(actor, actor.toString()).update();
  }
  @AfterAll static void close() throws IOException { DATABASE.close(); }

  @Test void acceptsDeclaredActorWithoutBearer() throws Exception {
    http.perform(get("/api/v1/catalog/work-fronts").header("X-Actor-Id", actor.toString()))
        .andExpect(status().isOk()).andExpect(content().json("[]"));
  }
  @Test void missingActorIsActionable() throws Exception {
    http.perform(get("/api/v1/catalog/work-fronts"))
        .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("ACTOR_REQUIRED"));
  }
  @Test void inactiveActorIsRejected() throws Exception {
    jdbc.sql("update usuario set ativo = false where id = ?").param(actor).update();
    http.perform(get("/api/v1/catalog/work-fronts").header("X-Actor-Id", actor.toString()))
        .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("USER_INACTIVE"));
  }
  @Test void malformedActorIsActionable() throws Exception {
    http.perform(get("/api/v1/catalog/work-fronts").header("X-Actor-Id", "not-a-uuid"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors[0].field").value("X-Actor-Id"));
  }
  @Test void actorsResolveTheirOwnFronts() throws Exception {
    UUID front = UUID.randomUUID();
    jdbc.sql("insert into frente_trabalho values (?, ?, 'Frente MVP')")
        .params(front, front.toString()).update();
    jdbc.sql("insert into usuario_frente values (?, ?)").params(actor, front).update();
    http.perform(get("/api/v1/catalog/work-fronts").header("X-Actor-Id", actor.toString()))
        .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(front.toString()));
    UUID other = UUID.randomUUID();
    jdbc.sql("insert into usuario values (?, ?, 'Outro', true)").params(other, other.toString()).update();
    http.perform(get("/api/v1/catalog/work-fronts").header("X-Actor-Id", other.toString()))
        .andExpect(status().isOk()).andExpect(content().json("[]"));
  }
  @Test
  void technicianCannotLinkReinspectionOrDecideReleaseByCallingTheApi() throws Exception {
    String id = UUID.randomUUID().toString();
    http.perform(
            org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(
                    "/api/v1/nonconformities/" + id + "/reinspections")
                .header("X-Actor-Id", actor.toString())
                .contentType("application/json")
                .content("{\"expectedVersion\":1,\"revisionId\":\"" + UUID.randomUUID() + "\"}"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code").value("MANAGER_REQUIRED"));
    http.perform(
            org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(
                    "/api/v1/service-orders/revisions/" + id + "/release-decisions")
                .header("X-Actor-Id", actor.toString())
                .contentType("application/json")
                .content(
                    "{\"id\":\""
                        + UUID.randomUUID()
                        + "\",\"expectedEquipmentVersion\":1,\"released\":true,\"reason\":\"Tentativa"
                        + " indevida\"}"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code").value("MANAGER_REQUIRED"));
  }

  @Test void technicianCannotAssignOrReviewCorrectionsByCallingTheApi() throws Exception {
    String nc = UUID.randomUUID().toString();
    for (String action : new String[]{"assign", "review"}) {
      String body = action.equals("assign")
          ? "{\"expectedVersion\":1,\"responsibleId\":\"" + actor + "\",\"deadline\":\"2027-01-01T00:00:00Z\"}"
          : "{\"expectedVersion\":1,\"cycleId\":\"" + UUID.randomUUID() + "\",\"approved\":true,\"observation\":\"Conferido\"}";
      http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/nonconformities/" + nc + "/" + action)
          .header("X-Actor-Id", actor.toString()).contentType("application/json").content(body))
          .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("MANAGER_REQUIRED"));
    }
  }
}
