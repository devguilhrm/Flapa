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

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("mvp-no-auth")
class InspectionPreparationIT {
  static final EmbeddedPostgres DATABASE;

  static {
    try {
      DATABASE = EmbeddedPostgres.builder().start();
    } catch (java.io.IOException error) {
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
  final UUID actor = new UUID(0, 1601), other = new UUID(0, 1602), front = new UUID(0, 1603);
  final UUID machine = new UUID(0, 1604), version = new UUID(0, 1605), item = new UUID(0, 1606);

  @BeforeEach
  void seed() throws Exception {
    jdbc.sql(
            "truncate usuario,frente_trabalho,fabricante,categoria_equipamento,evento_saida"
                + " cascade")
        .update();
    jdbc.sql("insert into usuario values (?,'preparer','Técnico',true),(?,'other','Outro',true)")
        .params(actor, other)
        .update();
    jdbc.sql("insert into usuario_perfil_operacional values (?,'tecnico'),(?,'tecnico')")
        .params(actor, other)
        .update();
    jdbc.sql("insert into frente_trabalho values (?,'F','Frente')").param(front).update();
    jdbc.sql("insert into usuario_frente values (?,?),(?,?)")
        .params(actor, front, other, front)
        .update();
    jdbc.sql("insert into fabricante values (?,'Fabricante')").param(new UUID(0, 1607)).update();
    jdbc.sql("insert into categoria_equipamento values (?,'Categoria')")
        .param(new UUID(0, 1608))
        .update();
    jdbc.sql("insert into modelo_equipamento values (?,?,?,'Modelo')")
        .params(new UUID(0, 1609), new UUID(0, 1607), new UUID(0, 1608))
        .update();
    jdbc.sql("insert into equipamento(id,modelo_id,frota,ativo) values (?,?,'FL-PREP',true)")
        .params(machine, new UUID(0, 1609))
        .update();
    jdbc.sql("insert into lotacao_equipamento values (?,?,?,now(),null)")
        .params(new UUID(0, 1610), machine, front)
        .update();
    postAs(
            "/api/v1/catalog/checklists",
            actor,
            """
            {"modelId":"%s","versionId":"%s","categoryId":"%s","name":"Rotina","groups":[{"id":"%s","title":"Geral","items":[{"id":"%s","code":"01","description":"Estado","required":false,"allowsNotApplicable":true,"observationRequired":true,"evidenceRequired":false}]}]}
            """
                .formatted(new UUID(0, 1611), version, new UUID(0, 1608), new UUID(0, 1612), item))
        .andExpect(status().isOk());
  }

  @AfterAll
  static void close() throws java.io.IOException {
    DATABASE.close();
  }

  String open(int suffix) throws Exception {
    UUID order = new UUID(0, suffix), revision = new UUID(0, suffix + 100);
    postAs(
            "/api/v1/service-orders",
            actor,
            "{\"id\":\"" + order + "\",\"equipmentId\":\"" + machine + "\"}")
        .andExpect(status().isOk());
    postAs(
            "/api/v1/service-orders/" + order + "/revisions",
            actor,
            "{\"id\":\"" + revision + "\",\"checklistVersionId\":\"" + version + "\"}")
        .andExpect(status().isOk());
    return "/api/v1/service-orders/revisions/" + revision;
  }

  String command(int id, long base, String hour, String km, String at) {
    return """
    {"id":"%s","expectedVersion":%d,"location":"Pátio Norte","operator":"Ana","notes":"Antes do turno","hourMeter":%s,"odometer":%s,"observedAt":"%s"}
    """
        .formatted(new UUID(0, id), base, hour, km, at);
  }

  @Test
  void snapshotsModelMeterPolicyAndRequiresApplicableReadings() throws Exception {
    String model = "/api/v1/catalog/models/" + new UUID(0,1609) + "/meter-policy";
    http.perform(get(model).header("X-Actor-Id", actor.toString()))
        .andExpect(status().isOk()).andExpect(jsonPath("$.hourMeter").value("UNCONFIGURED"));
    String legacy = open(2600);
    String policy = """
      {"id":"%s","expectedVersion":0,"hourMeter":"REQUIRED","odometer":"NOT_APPLICABLE","reason":"Modelo sem hodômetro"}
      """.formatted(new UUID(0,2601));
    postAs(model, actor, policy).andExpect(status().isForbidden());
    jdbc.sql("update usuario_perfil_operacional set perfil='administrador' where usuario_id=?").param(other).update();
    postAs(model, other, policy).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
    postAs(model, other, policy).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
    postAs(model, other, policy.replace("Modelo sem", "Alteração sem")).andExpect(status().isConflict());
    String required = open(2700);
    postAs(required + "/seal", actor, "{\"expectedVersion\":1,\"findings\":[]}")
        .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.code").value("METER_REQUIRED"));
    postAs(required + "/preparation", actor, command(2701,1,"100","100","2026-12-16T10:00:00Z"))
        .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.code").value("METER_NOT_APPLICABLE"));
    String optional = policy.replace(new UUID(0,2601).toString(),new UUID(0,2602).toString())
        .replace("expectedVersion\":0","expectedVersion\":1").replace("REQUIRED","OPTIONAL");
    postAs(model, other, optional).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(2));
    String next = open(2900);
    http.perform(get(next + "/content").header("X-Actor-Id", actor.toString()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.meterConfiguration.hourMeter").value("OPTIONAL"))
        .andExpect(jsonPath("$.meterConfiguration.version").value(2));
    http.perform(get(required + "/content").header("X-Actor-Id",actor.toString()))
        .andExpect(status().isOk()).andExpect(jsonPath("$.meterConfiguration.hourMeter").value("REQUIRED"))
        .andExpect(jsonPath("$.meterConfiguration.version").value(1));
    http.perform(get(legacy + "/content").header("X-Actor-Id",actor.toString()))
        .andExpect(status().isOk()).andExpect(jsonPath("$.meterConfiguration.hourMeter").value("UNCONFIGURED"));
    postAs(required + "/preparation", actor, command(2702,1,"100","null","2026-12-16T10:00:00Z"))
        .andExpect(status().isOk());
    var rejection = org.junit.jupiter.api.Assertions.assertThrows(
        org.springframework.dao.DataIntegrityViolationException.class,
        () -> jdbc.sql("""
            insert into preparacao_revisao
              (id,revisao_id,ator_id,versao_base,local_execucao,operador,observacao,horimetro,quilometragem,observada_em)
            select ?,revisao_id,ator_id,versao_base+1,local_execucao,operador,observacao,horimetro,100,observada_em
              from preparacao_revisao where id=?
            """).params(new UUID(0, 2703), new UUID(0, 2702)).update());
    org.junit.jupiter.api.Assertions.assertTrue(rejection.getMessage().contains("Medidor nao aplicavel"));
    postAs(required + "/seal", actor, "{\"expectedVersion\":2,\"findings\":[]}")
        .andExpect(status().isOk());
    String rectified = new UUID(0,2801).toString();
    postAs(required + "/rectifications",actor,"{\"id\":\""+rectified+"\",\"reason\":\"Conferência da revisão\"}")
        .andExpect(status().isOk());
    http.perform(get("/api/v1/service-orders/revisions/"+rectified+"/content").header("X-Actor-Id",actor.toString()))
        .andExpect(status().isOk()).andExpect(jsonPath("$.meterConfiguration.version").value(1));
    org.junit.jupiter.api.Assertions.assertThrows(org.springframework.dao.DataIntegrityViolationException.class,
      () -> jdbc.sql("update revisao_ordem_servico set politica_medidor_id=null where id=?").param(new UUID(0,2801)).update());
  }

  @Test
  void concurrentMeterPoliciesFromTheSameBaseHaveOnlyOneWinner() throws Exception {
    jdbc.sql("update usuario_perfil_operacional set perfil='administrador' where usuario_id in (?,?)")
        .params(actor, other).update();
    String route = "/api/v1/catalog/models/" + new UUID(0, 1609) + "/meter-policy";
    var barrier = new java.util.concurrent.CyclicBarrier(2);
    try (var executor = java.util.concurrent.Executors.newFixedThreadPool(2)) {
      var results = java.util.List.of(actor, other).stream().map(manager -> executor.submit(() -> {
        barrier.await(5, java.util.concurrent.TimeUnit.SECONDS);
        return postAs(route, manager, """
            {"id":"%s","expectedVersion":0,"hourMeter":"REQUIRED","odometer":"OPTIONAL","reason":"Manual"}
            """.formatted(UUID.randomUUID())).andReturn().getResponse().getStatus();
      })).toList();
      var statuses = new java.util.ArrayList<Integer>();
      for (var result : results) statuses.add(result.get(10, java.util.concurrent.TimeUnit.SECONDS));
      statuses.sort(Integer::compareTo);
      org.junit.jupiter.api.Assertions.assertEquals(java.util.List.of(200, 409), statuses);
    }
    org.junit.jupiter.api.Assertions.assertEquals(1L,
        jdbc.sql("select count(*) from politica_medidor_modelo").query(Long.class).single());
  }

  @Test
  void preservesPreparationReceiptAndSealedContent() throws Exception {
    String revision = open(1700), body = command(1900, 1, "100.25", "1200", "2026-12-13T10:00:00Z");
    postAs(revision + "/preparation", other, body).andExpect(status().isForbidden());
    postAs(revision + "/preparation", actor, body)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(2));
    postAs(revision + "/preparation", actor, body)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(2));
    http.perform(get(revision + "/content").header("X-Actor-Id", actor.toString()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.preparation.details.location").value("Pátio Norte"))
        .andExpect(jsonPath("$.preparation.details.hourMeter").value("100.25"));
    postAs(revision + "/preparation", actor, body.replace("Ana", "Outra"))
        .andExpect(status().isConflict());
    postAs(revision + "/seal", actor, "{\"expectedVersion\":2,\"findings\":[]}")
        .andExpect(status().isOk());
    postAs(revision + "/preparation", actor, body)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(2));
    postAs(
            revision + "/preparation",
            actor,
            command(1901, 3, "101.00", "1201", "2026-12-13T11:00:00Z"))
        .andExpect(status().isConflict());
    String manifest =
        jdbc.sql("select manifesto from revisao_ordem_servico where id=?")
            .param(new UUID(0, 1800))
            .query(String.class)
            .single();
    Assertions.assertTrue(manifest.contains("Pátio Norte"));
    Assertions.assertTrue(manifest.contains("100.25"));
    Assertions.assertEquals(
        1L, jdbc.sql("select count(*) from preparacao_revisao").query(Long.class).single());
  }

  @Test
  void comparesEventTimeAgainstBothNeighborsAndRejectsInvalidPrecision() throws Exception {
    String before = open(1700), after = open(1701), between = open(1702);
    postAs(
            before + "/preparation",
            actor,
            command(1900, 1, "100.00", "1000", "2026-12-13T10:00:00Z"))
        .andExpect(status().isOk());
    postAs(
            after + "/preparation",
            actor,
            command(1901, 1, "200.00", "2000", "2026-12-13T12:00:00Z"))
        .andExpect(status().isOk());
    postAs(
            between + "/preparation",
            actor,
            command(1902, 1, "99.00", "1500", "2026-12-13T11:00:00Z"))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.code").value("MEASUREMENT_REGRESSION"));
    postAs(
            between + "/preparation",
            actor,
            command(1902, 1, "201.00", "1500", "2026-12-13T11:00:00Z"))
        .andExpect(status().isUnprocessableEntity());
    postAs(
            between + "/preparation",
            actor,
            command(1902, 1, "150.001", "1500", "2026-12-13T11:00:00Z"))
        .andExpect(status().isUnprocessableEntity());
    postAs(
            between + "/preparation",
            actor,
            command(1902, 1, "150.00", "1500.1", "2026-12-13T11:00:00Z"))
        .andExpect(status().isUnprocessableEntity());
    postAs(
            between + "/preparation",
            actor,
            command(1902, 1, "150.00", "1500", "2026-12-13T11:00:00Z"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(2));
  }

  @Test
  void preservesInheritedPreparationAndRejectsDirectSqlMutation() throws Exception {
    String source = open(1700);
    postAs(
            source + "/preparation",
            actor,
            command(1900, 1, "100.25", "9007199254740993", "2026-12-13T10:00:00Z"))
        .andExpect(status().isOk());
    http.perform(get(source + "/content").header("X-Actor-Id", actor.toString()))
        .andExpect(jsonPath("$.preparation.details.odometer").value("9007199254740993"));
    postAs(source + "/seal", actor, "{\"expectedVersion\":2,\"findings\":[]}")
        .andExpect(status().isOk());
    String before =
        jdbc.sql("select manifesto from revisao_ordem_servico where id=?")
            .param(new UUID(0, 1800))
            .query(String.class)
            .single();
    postAs(
            source + "/rectifications",
            actor,
            "{\"id\":\"" + new UUID(0, 1801) + "\",\"reason\":\"Corrigir contexto\"}")
        .andExpect(status().isOk());
    String target = "/api/v1/service-orders/revisions/" + new UUID(0, 1801);
    http.perform(get(target + "/content").header("X-Actor-Id", actor.toString()))
        .andExpect(jsonPath("$.preparation.details.location").value("Pátio Norte"));
    String correction = command(1901, 1, "101.25", "9007199254740994", "2026-12-13T11:00:00Z")
        .replace("Pátio Norte", "Pátio Sul");
    postAs(target + "/preparation", actor, correction)
        .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("MANAGER_REQUIRED"));
    Assertions.assertThrows(org.springframework.dao.DataIntegrityViolationException.class, () ->
        jdbc.sql("insert into preparacao_revisao(id,revisao_id,ator_id,versao_base,local_execucao,operador,observacao,horimetro,observada_em,motivo_correcao) values(?,?,?,1,'','','',101.25,'2026-12-13T11:00:00Z','Tentativa direta')")
            .params(UUID.randomUUID(), new UUID(0,1801), actor).update());
    UUID manager = new UUID(0, 1613);
    jdbc.sql("insert into usuario values (?,'preparation-manager','Gestor',true)").param(manager).update();
    jdbc.sql("insert into usuario_perfil_operacional values (?,'administrador')").param(manager).update();
    jdbc.sql("insert into usuario_frente values (?,?)").params(manager, front).update();
    postAs(target + "/preparation", manager, correction)
        .andExpect(status().isUnprocessableEntity());
    String approved = correction.stripTrailing().replace("\"observedAt\"", "\"correctionReason\":\"Leitura conferida no equipamento\",\"observedAt\"");
    postAs(target + "/preparation", manager, approved).andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(2));
    postAs(target + "/preparation", manager, approved).andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(2));
    postAs(target + "/preparation", manager, approved.replace("Leitura conferida", "Outro motivo"))
        .andExpect(status().isConflict());
    http.perform(get(target + "/content").header("X-Actor-Id", actor.toString()))
        .andExpect(jsonPath("$.preparation.correctionReason").value("Leitura conferida no equipamento"))
        .andExpect(jsonPath("$.preparation.actorId").value(manager.toString()))
        .andExpect(jsonPath("$.preparation.details.hourMeter").value("101.25"));
    Assertions.assertEquals(
        before,
        jdbc.sql("select manifesto from revisao_ordem_servico where id=?")
            .param(new UUID(0, 1800))
            .query(String.class)
            .single());
    http.perform(get(source + "/content").header("X-Actor-Id", actor.toString()))
        .andExpect(jsonPath("$.preparation.details.location").value("Pátio Norte"));
    Assertions.assertThrows(
        org.springframework.jdbc.UncategorizedSQLException.class,
        () ->
            jdbc.sql("update preparacao_revisao set operador='Outra' where id=?")
                .param(new UUID(0, 1900))
                .update());
    Assertions.assertThrows(
        org.springframework.dao.DataIntegrityViolationException.class,
        () ->
            jdbc.sql(
                    "insert into"
                        + " preparacao_revisao(id,revisao_id,ator_id,versao_base,local_execucao,operador,observacao)"
                        + " values(?,?,?,3,'','','')")
                .params(new UUID(0, 1902), new UUID(0, 1800), actor)
                .update());
    Assertions.assertThrows(
        org.springframework.dao.DataIntegrityViolationException.class,
        () ->
            jdbc.sql(
                    "insert into"
                        + " preparacao_revisao(id,revisao_id,ator_id,versao_base,local_execucao,operador,observacao,horimetro,observada_em)"
                        + " values(?,?,?,2,'','','',1.001,now())")
                .params(new UUID(0, 1903), new UUID(0, 1801), actor)
                .update());
    http.perform(get(target).header("X-Actor-Id", actor.toString()))
        .andExpect(jsonPath("$.version").value(2));
  }

  @Test
  void latestReadingsUseEventTimeAndPreserveOrderScope() throws Exception {
    String early = open(1700), late = open(1701);
    postAs(late + "/preparation", actor, command(1900,1,"200.25","2000","2026-12-13T12:00:00Z"))
        .andExpect(status().isOk());
    postAs(early + "/preparation", actor, command(1901,1,"100.25","1000","2026-12-13T10:00:00Z"))
        .andExpect(status().isOk());
    String path = "/api/v1/service-orders/equipment/" + machine + "/readings";
    http.perform(get(path).header("X-Actor-Id",actor.toString())).andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(2))
        .andExpect(jsonPath("$[?(@.meter=='HOUR_METER')].value").value(org.hamcrest.Matchers.contains("200.25")))
        .andExpect(jsonPath("$[0].orderId").value(new UUID(0,1701).toString()));
    http.perform(get(path).header("X-Actor-Id",other.toString())).andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(0));
    UUID destination = new UUID(0, 2200);
    jdbc.sql("insert into frente_trabalho values (?,'DEST','Destino')").param(destination).update();
    jdbc.sql("update lotacao_equipamento set fim=clock_timestamp() where equipamento_id=? and fim is null").param(machine).update();
    jdbc.sql("insert into lotacao_equipamento values (?,?,?,clock_timestamp(),null)").params(UUID.randomUUID(),machine,destination).update();
    http.perform(get(path).header("X-Actor-Id",actor.toString())).andExpect(status().isForbidden());
    jdbc.sql("insert into usuario_frente values (?,?)").params(actor,destination).update();
    jdbc.sql("delete from usuario_frente where usuario_id=? and frente_trabalho_id=?").params(actor,front).update();
    http.perform(get(path).header("X-Actor-Id",actor.toString())).andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(0));
  }

  @Test
  void rejectsRegressionInsideTheSameInspection() throws Exception {
    String revision = open(1700);
    postAs(
            revision + "/preparation",
            actor,
            command(1900, 1, "100.00", "1000", "2026-12-13T10:00:00Z"))
        .andExpect(status().isOk());
    postAs(
            revision + "/preparation",
            actor,
            command(1901, 2, "99.00", "1001", "2026-12-13T11:00:00Z"))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.code").value("MEASUREMENT_REGRESSION"));
    http.perform(get(revision).header("X-Actor-Id", actor.toString()))
        .andExpect(jsonPath("$.version").value(2));
  }

  @Test
  void serializesTwoInspectionsAgainstTheSameEquipment() throws Exception {
    String early = open(1700), late = open(1701);
    var barrier = new java.util.concurrent.CyclicBarrier(2);
    try (var pool = java.util.concurrent.Executors.newFixedThreadPool(2)) {
      var a =
          pool.submit(() -> {
            barrier.await(10, java.util.concurrent.TimeUnit.SECONDS);
            return postAs(
                    early + "/preparation",
                    actor,
                    command(1900, 1, "100", null, "2026-12-13T10:00:00Z"))
                .andReturn()
                .getResponse()
                .getStatus();
          });
      var b =
          pool.submit(() -> {
            barrier.await(10, java.util.concurrent.TimeUnit.SECONDS);
            return postAs(
                    late + "/preparation",
                    actor,
                    command(1901, 1, "90", null, "2026-12-13T12:00:00Z"))
                .andReturn()
                .getResponse()
                .getStatus();
          });
      var statuses =
          new java.util.ArrayList<>(
              java.util.List.of(
                  a.get(15, java.util.concurrent.TimeUnit.SECONDS),
                  b.get(15, java.util.concurrent.TimeUnit.SECONDS)));
      statuses.sort(Integer::compareTo);
      Assertions.assertEquals(java.util.List.of(200, 422), statuses);
    }
    Assertions.assertEquals(
        1L, jdbc.sql("select count(*) from preparacao_revisao").query(Long.class).single());
  }

  @Test
  void recoversCommittedReceiptAfterCancellationAndKeepsItsReadings() throws Exception {
    String revision=open(1700);
    String body=command(1900,1,"100.00","1000","2026-12-13T10:00:00Z");
    postAs(revision+"/preparation",actor,body).andExpect(status().isOk());
    UUID manager=new UUID(0,1613);
    jdbc.sql("insert into usuario values (?,'preparation-manager','Gestor',true)").param(manager).update();
    jdbc.sql("insert into usuario_perfil_operacional values (?,'administrador')").param(manager).update();
    jdbc.sql("insert into usuario_frente values (?,?)").params(manager,front).update();
    postAs("/api/v1/service-orders/"+new UUID(0,1700)+"/cancel",manager,
        "{\"expectedVersion\":1,\"reason\":\"Execução cancelada com leitura preservada\"}")
        .andExpect(status().isOk());
    postAs(revision+"/preparation",actor,body)
        .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(2));
    postAs(revision+"/preparation",other,body).andExpect(status().isForbidden());
    postAs(revision+"/preparation",actor,command(1902,2,"101.00","1001","2026-12-13T11:00:00Z"))
        .andExpect(status().isConflict());
    String next=open(1701);
    postAs(next+"/preparation",actor,command(1901,1,"99.00","1001","2026-12-13T11:00:00Z"))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.code").value("MEASUREMENT_REGRESSION"));
    Assertions.assertEquals(1L,jdbc.sql("select count(*) from preparacao_revisao").query(Long.class).single());
  }

  @Test
  void startsUnscheduledInspectionAtomicallyAndReplaysTheSameIdentities() throws Exception {
    UUID order = new UUID(0, 2101), revision = new UUID(0, 2102);
    String body = """
        {"id":"%s","revisionId":"%s","equipmentId":"%s","checklistVersionId":"%s"}
        """.formatted(order, revision, machine, version);
    postAs("/api/v1/service-orders/inspections", actor, body)
        .andExpect(status().isOk()).andExpect(jsonPath("$.orderId").value(order.toString()))
        .andExpect(jsonPath("$.revisionId").value(revision.toString()));
    postAs("/api/v1/service-orders/inspections", actor, body)
        .andExpect(status().isOk()).andExpect(jsonPath("$.revisionId").value(revision.toString()));
    http.perform(get("/api/v1/service-orders/" + order).header("X-Actor-Id", actor.toString()))
        .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("IN_PROGRESS"));
    Assertions.assertEquals(1L, jdbc.sql("select count(*) from ordem_servico").query(Long.class).single());
    Assertions.assertEquals(1L, jdbc.sql("select count(*) from revisao_ordem_servico").query(Long.class).single());
    postAs("/api/v1/service-orders/inspections", other, body).andExpect(status().isForbidden());
  }

  @Test
  void invalidChecklistRollsBackTheEntireUnscheduledStart() throws Exception {
    postAs("/api/v1/service-orders/inspections", actor, """
        {"id":"%s","revisionId":"%s","equipmentId":"%s","checklistVersionId":"%s"}
        """.formatted(new UUID(0, 2103), new UUID(0, 2104), machine, UUID.randomUUID()))
        .andExpect(status().isUnprocessableEntity());
    Assertions.assertEquals(0L, jdbc.sql("select count(*) from ordem_servico").query(Long.class).single());
    Assertions.assertEquals(0L, jdbc.sql("select count(*) from evento_saida").query(Long.class).single());
  }

  @Test
  void preservesPngAndJpegBytesAndRejectsInvalidUploadsWithoutChangingRevision() throws Exception {
    String revision = open(2900);
    postAs(revision + "/answers", actor, "{\"expectedVersion\":1,\"responses\":[{\"itemId\":\""+item+"\",\"condition\":\"CONFORMING\",\"observation\":\"Foto de campo\"}]}")
        .andExpect(status().isOk());
    var image = new java.awt.image.BufferedImage(2,2,java.awt.image.BufferedImage.TYPE_INT_RGB);
    long base = 2;
    for (String format : java.util.List.of("png","jpeg")) {
      var bytes = new java.io.ByteArrayOutputStream();
      Assertions.assertTrue(javax.imageio.ImageIO.write(image,format,bytes));
      UUID fileId = new UUID(0,2900+base);
      var upload = new org.springframework.mock.web.MockMultipartFile("file","campo."+format,"image/"+format,bytes.toByteArray());
      for (int retry=0;retry<2;retry++) {
        http.perform(multipart(revision+"/items/"+item+"/evidence").file(upload)
            .param("id",fileId.toString()).param("expectedVersion",Long.toString(base)).header("X-Actor-Id",actor.toString()))
          .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(base+1));
      }
      http.perform(get("/api/v1/service-orders/evidence/"+fileId).header("X-Actor-Id",actor.toString()))
        .andExpect(status().isOk()).andExpect(content().contentType("image/"+format)).andExpect(content().bytes(bytes.toByteArray()));
      http.perform(get("/api/v1/service-orders/evidence/"+fileId).header("X-Actor-Id",other.toString()))
        .andExpect(status().isForbidden());
      base++;
    }
    for (byte[] invalid : java.util.List.of(new byte[0],"<html>imagem inválida</html>".getBytes(java.nio.charset.StandardCharsets.UTF_8),new byte[10*1024*1024+1])) {
      http.perform(multipart(revision+"/items/"+item+"/evidence")
          .file(new org.springframework.mock.web.MockMultipartFile("file","invalida.png","image/png",invalid))
          .param("id",UUID.randomUUID().toString()).param("expectedVersion","4").header("X-Actor-Id",actor.toString()))
        .andExpect(status().isUnprocessableEntity());
    }
    http.perform(get(revision).header("X-Actor-Id",actor.toString())).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(4));
    Assertions.assertEquals(2L,jdbc.sql("select count(*) from evidencia_resposta").query(Long.class).single());
  }
  org.springframework.test.web.servlet.ResultActions postAs(String path, UUID actor, String body)
      throws Exception {
    return http.perform(
        post(path)
            .header("X-Actor-Id", actor.toString())
            .contentType("application/json")
            .content(body));
  }
}
