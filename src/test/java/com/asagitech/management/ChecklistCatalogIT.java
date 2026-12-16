package com.asagitech.management;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.util.UUID;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.*;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = "app.mvp.bootstrap.enabled=true")
@AutoConfigureMockMvc
@ActiveProfiles("mvp-no-auth")
class ChecklistCatalogIT {
  static final EmbeddedPostgres DATABASE;
  static { try { DATABASE = EmbeddedPostgres.builder().start(); }
    catch (java.io.IOException error) { throw new ExceptionInInitializerError(error); } }
  @DynamicPropertySource static void database(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", () -> DATABASE.getJdbcUrl("postgres", "postgres"));
    registry.add("spring.datasource.username", () -> "postgres");
    registry.add("spring.datasource.password", () -> "");
  }
  @AfterAll static void close() throws Exception { DATABASE.close(); }
  @Autowired MockMvc http;
  @Autowired JdbcClient jdbc;
  static final String ACTOR = "00000000-0000-0000-0000-000000000502";

  @Test void technicianBrowsesPublishedCatalogAndPreservesArchivedContent() throws Exception {
    UUID category = UUID.randomUUID(), model = UUID.randomUUID(), first = UUID.randomUUID(), next = UUID.randomUUID();
    jdbc.sql("insert into categoria_equipamento values (?,?)").params(category, "Categoria " + category).update();
    publish(model, first, category, "Motor original");
    publish(model, next, category, "Motor atualizado");
    http.perform(get("/api/v1/catalog/checklists").header("X-Actor-Id", ACTOR)
        .param("categoryId", category.toString()).param("q", "pré-uso").param("limit", "1"))
        .andExpect(status().isOk()).andExpect(header().string("X-Total-Count", "1"))
        .andExpect(jsonPath("$[0].id").value(next.toString()))
        .andExpect(jsonPath("$[0].modelId").value(model.toString()))
        .andExpect(jsonPath("$[0].publishedById").value(ACTOR))
        .andExpect(jsonPath("$[0].publishedAt").isNotEmpty())
        .andExpect(jsonPath("$[0].number").value(2));
    http.perform(get("/api/v1/catalog/checklists/" + first).header("X-Actor-Id", ACTOR))
        .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ARCHIVED"))
        .andExpect(jsonPath("$.groups[0].items[0].description").value("Motor original"))
        .andExpect(jsonPath("$.groups[0].items[0].instruction").doesNotExist());
    http.perform(get("/api/v1/catalog/checklists").header("X-Actor-Id", ACTOR).param("limit", "0"))
        .andExpect(status().isUnprocessableEntity());
    http.perform(get("/api/v1/catalog/checklists/" + UUID.randomUUID()).header("X-Actor-Id", ACTOR))
        .andExpect(status().isNotFound());
    http.perform(get("/api/v1/catalog/checklists")).andExpect(status().isBadRequest());
  }

  void publish(UUID model, UUID version, UUID category, String question) throws Exception {
    String body = """
      {"modelId":"%s","versionId":"%s","categoryId":"%s","name":"Pré-uso",
       "groups":[{"id":"%s","title":"Mecânica","items":[{"id":"%s","code":"01",
       "description":"%s","required":true,"allowsNotApplicable":false,
       "observationRequired":true,"evidenceRequired":false}]}]}
      """.formatted(model, version, category, UUID.randomUUID(), UUID.randomUUID(), question);
    http.perform(post("/api/v1/catalog/checklists").header("X-Actor-Id", ACTOR)
        .contentType("application/json").content(body)).andExpect(status().isOk());
  }

  @Test void savesIncompleteDefinitionWithVersionAndAuthorWithoutPublishing() throws Exception {
    UUID draft = UUID.randomUUID(), model = UUID.randomUUID(), version = UUID.randomUUID();
    String body = """
      {"expectedVersion":0,"definition":{"modelId":"%s","versionId":"%s","categoryId":null,
      "name":"Em preparação","groups":[]}}
      """.formatted(model, version);
    for (int retry = 0; retry < 2; retry++)
      http.perform(post("/api/v1/catalog/checklist-drafts/" + draft).header("X-Actor-Id", ACTOR)
          .contentType("application/json").content(body))
          .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
    http.perform(get("/api/v1/catalog/checklist-drafts").header("X-Actor-Id", ACTOR))
        .andExpect(status().isOk()).andExpect(jsonPath("$[?(@.id == '" + draft + "')].definition.name").value("Em preparação"));
    http.perform(get("/api/v1/catalog/checklist-drafts/" + draft)
        .header("X-Actor-Id", "00000000-0000-0000-0000-000000000501"))
        .andExpect(status().isNotFound());
    http.perform(post("/api/v1/catalog/checklist-drafts/" + draft).header("X-Actor-Id", ACTOR)
        .contentType("application/json").content(body.replace("Em preparação", "Outro conteúdo")))
        .andExpect(status().isConflict());
    org.junit.jupiter.api.Assertions.assertEquals(0L,
        jdbc.sql("select count(*) from versao_checklist where id=?").param(version).query(Long.class).single());
    String second = body.replace("expectedVersion\":0", "expectedVersion\":1").replace("Em preparação", "Mais detalhes");
    http.perform(post("/api/v1/catalog/checklist-drafts/" + draft).header("X-Actor-Id", ACTOR)
        .contentType("application/json").content(second))
        .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(2));
    http.perform(post("/api/v1/catalog/checklist-drafts/" + draft).header("X-Actor-Id", ACTOR)
        .contentType("application/json").content(body))
        .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
    org.junit.jupiter.api.Assertions.assertThrows(org.springframework.dao.DataAccessException.class,
        () -> jdbc.sql("update versao_rascunho_checklist set numero=numero where rascunho_id=?").param(draft).update());
  }

  @Test void concurrentDraftChangesDoNotOverwriteEachOther() throws Exception {
    UUID draft = UUID.randomUUID(), model = UUID.randomUUID(), version = UUID.randomUUID();
    String definition = """
      {"modelId":"%s","versionId":"%s","categoryId":null,"name":"Inicial","groups":[]}
      """.formatted(model, version).strip();
    http.perform(post("/api/v1/catalog/checklist-drafts/" + draft).header("X-Actor-Id", ACTOR)
        .contentType("application/json").content("{\"expectedVersion\":0,\"definition\":" + definition + "}"))
        .andExpect(status().isOk());
    var barrier = new java.util.concurrent.CyclicBarrier(2);
    try (var pool = java.util.concurrent.Executors.newFixedThreadPool(2)) {
      var requests = java.util.List.of("Primeira", "Segunda").stream().map(name -> pool.submit(() -> {
        barrier.await(10, java.util.concurrent.TimeUnit.SECONDS);
        return http.perform(post("/api/v1/catalog/checklist-drafts/" + draft).header("X-Actor-Id", ACTOR)
            .contentType("application/json").content("{\"expectedVersion\":1,\"definition\":"
                + definition.replace("Inicial", name) + "}"))
            .andReturn().getResponse().getStatus();
      })).toList();
      var statuses = new java.util.ArrayList<Integer>();
      for (var request : requests) statuses.add(request.get(15, java.util.concurrent.TimeUnit.SECONDS));
      statuses.sort(Integer::compareTo);
      org.junit.jupiter.api.Assertions.assertEquals(java.util.List.of(200,409), statuses);
    }
    org.junit.jupiter.api.Assertions.assertEquals(2L,
        jdbc.sql("select count(*) from versao_rascunho_checklist where rascunho_id=?").param(draft).query(Long.class).single());
  }
  @Test void rejectsIncompletePublicationWithoutInternalError() throws Exception {
    http.perform(post("/api/v1/catalog/checklists").header("X-Actor-Id", ACTOR)
        .contentType("application/json").content("""
          {"modelId":null,"versionId":null,"categoryId":null,"name":"Incompleto",
            "groups":[{"id":"00000000-0000-0000-0000-000000009001","title":"Geral",
            "items":[{"id":"00000000-0000-0000-0000-000000009002","code":"01","description":"Estado",
            "required":true,"allowsNotApplicable":false,"observationRequired":false,"evidenceRequired":false}]}]}
          """))
        .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
  }
  @Test void publicationFreezesDraftAndPreservesItsSnapshot() throws Exception {
    UUID draft = UUID.randomUUID(), model = UUID.randomUUID(), version = UUID.randomUUID(), category = UUID.randomUUID();
    jdbc.sql("insert into categoria_equipamento values (?,?)").params(category, "Categoria " + category).update();
    String definition = """
      {"modelId":"%s","versionId":"%s","categoryId":"%s","name":"Rascunho publicado",
       "groups":[{"id":"%s","title":"Geral","items":[{"id":"%s","code":"01","description":"Freio",
        "instruction":"Verificar com o motor desligado","required":true,"allowsNotApplicable":false,
        "observationRequired":true,"evidenceRequired":false}]}]}
      """.formatted(model, version, category, UUID.randomUUID(), UUID.randomUUID()).strip();
    String first = "{\"expectedVersion\":0,\"definition\":" + definition + "}";
    http.perform(post("/api/v1/catalog/checklists").header("X-Actor-Id", ACTOR)
        .contentType("application/json")
        .content(definition.replace("\"observationRequired\":true", "\"observationRequired\":false")))
        .andExpect(status().isUnprocessableEntity());
    http.perform(post("/api/v1/catalog/checklist-drafts/" + draft).header("X-Actor-Id", ACTOR)
        .contentType("application/json").content(first)).andExpect(status().isOk());
    for (int retry = 0; retry < 2; retry++)
      http.perform(post("/api/v1/catalog/checklists").header("X-Actor-Id", ACTOR)
          .contentType("application/json").content(definition)).andExpect(status().isOk());
    http.perform(get("/api/v1/catalog/checklists/" + version).header("X-Actor-Id", ACTOR))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.groups[0].items[0].instruction").value("Verificar com o motor desligado"));
    org.junit.jupiter.api.Assertions.assertThrows(org.springframework.dao.DataAccessException.class,
        () -> jdbc.sql("""
            update item_checklist set instrucao='Mudança direta' where grupo_id in
              (select id from grupo_checklist where versao_id=?)
            """).param(version).update());
    http.perform(post("/api/v1/catalog/checklists").header("X-Actor-Id", ACTOR)
        .contentType("application/json")
        .content(definition.replace("Verificar com o motor desligado", "Outra instrução")))
        .andExpect(status().isConflict());
    http.perform(post("/api/v1/catalog/checklist-drafts/" + draft).header("X-Actor-Id", ACTOR)
        .contentType("application/json").content(first.replace("expectedVersion\":0", "expectedVersion\":1")))
        .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CHECKLIST_PUBLISHED"));
    http.perform(get("/api/v1/catalog/checklist-drafts").header("X-Actor-Id", ACTOR))
        .andExpect(status().isOk()).andExpect(jsonPath("$[?(@.id == '" + draft + "')]").isEmpty());
    org.junit.jupiter.api.Assertions.assertThrows(org.springframework.dao.DataAccessException.class,
        () -> jdbc.sql("insert into versao_rascunho_checklist select rascunho_id,2,definicao,now() from versao_rascunho_checklist where rascunho_id=?")
            .param(draft).update());
    org.junit.jupiter.api.Assertions.assertEquals(1L,
        jdbc.sql("select count(*) from publicacao_checklist where versao_id=?").param(version).query(Long.class).single());
  }

  @Test void replaysLegacyPublicationWithItsOriginalObservationPolicy() throws Exception {
    UUID category = UUID.randomUUID(), model = UUID.randomUUID(), version = UUID.randomUUID();
    UUID group = UUID.randomUUID(), item = UUID.randomUUID();
    var original = new com.asagitech.management.checklists.domain.ChecklistVersion(version);
    original.addGroup(new com.asagitech.management.checklists.domain.ChecklistVersion.Group(
        group, "Geral", java.util.List.of(new com.asagitech.management.checklists.domain.ChecklistVersion.Item(
            item, "01", "Freio", true, false, false, false, null))));
    original.publish();
    jdbc.sql("insert into categoria_equipamento values (?,?)").params(category, "Categoria histórica " + category).update();
    jdbc.sql("insert into modelo_checklist values (?,'Rotina anterior',?)").params(model, category).update();
    jdbc.sql("insert into versao_checklist(id,modelo_checklist_id,numero,situacao,comando_publicacao) values(?,?,1,'DRAFT',?)")
        .params(version, model, original.publicationFingerprint(model, category, "Rotina anterior")).update();
    jdbc.sql("insert into grupo_checklist values(?,?,'Geral',1)").params(group, version).update();
    jdbc.sql("insert into item_checklist values(?,?,'01','Freio',1,true,false,false,false)")
        .params(item, group).update();
    jdbc.sql("update versao_checklist set situacao='PUBLISHED' where id=?").param(version).update();
    String command = """
        {"modelId":"%s","versionId":"%s","categoryId":"%s","name":"Rotina anterior",
          "groups":[{"id":"%s","title":"Geral","items":[{"id":"%s","code":"01","description":"Freio",
            "required":true,"allowsNotApplicable":false,"observationRequired":false,"evidenceRequired":false}]}]}
        """.formatted(model, version, category, group, item);
    http.perform(post("/api/v1/catalog/checklists").header("X-Actor-Id", ACTOR)
        .contentType("application/json").content(command)).andExpect(status().isOk());
    http.perform(get("/api/v1/catalog/checklists/" + version).header("X-Actor-Id", ACTOR))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.groups[0].items[0].observationRequired").value(false));
  }
}
