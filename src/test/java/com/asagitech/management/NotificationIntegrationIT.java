package com.asagitech.management;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.*;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties={"app.notifications.enabled=false"})
@ActiveProfiles("mvp-no-auth")
@AutoConfigureMockMvc
class NotificationIntegrationIT {
  static final EmbeddedPostgres DATABASE;
  static { try { DATABASE=EmbeddedPostgres.builder().start(); } catch(Exception e) {throw new ExceptionInInitializerError(e);} }
  @DynamicPropertySource static void database(DynamicPropertyRegistry r) {
    r.add("spring.datasource.url",()->DATABASE.getJdbcUrl("postgres","postgres"));
    r.add("spring.datasource.username",()->"postgres");r.add("spring.datasource.password",()->"");
  }
  @AfterAll static void stop() throws Exception {DATABASE.close();}
  @Autowired MockMvc http;
  @Autowired JdbcClient jdbc;
  UUID manager,technician,front;
  @BeforeEach void seed() {
    jdbc.sql("truncate usuario,frente_trabalho,fabricante,categoria_equipamento,evento_saida,evento_processado,componente,tipo_defeito cascade").update();
    manager=UUID.randomUUID();technician=UUID.randomUUID();front=UUID.randomUUID();
    jdbc.sql("insert into usuario values (?,?,'Gestor',true),(?,?,'Técnico',true)").params(manager,manager.toString(),technician,technician.toString()).update();
    jdbc.sql("insert into frente_trabalho values (?,'N','Norte')").param(front).update();
    jdbc.sql("insert into usuario_frente values (?,?),(?,?)").params(manager,front,technician,front).update();
    jdbc.sql("insert into usuario_perfil_operacional values (?,'administrador'),(?,'tecnico')").params(manager,technician).update();
  }
  @Test void preferencesAreCentralVersionedAndPrivateWithoutDeletingInbox() throws Exception {
    String path="/api/v1/notifications/preferences";
    http.perform(get(path).header("X-Actor-Id",manager.toString())).andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(0)).andExpect(jsonPath("$.systemNotices").value(true))
        .andExpect(jsonPath("$.inspectionSummary").value(false));
    String body="{\"expectedVersion\":0,\"systemNotices\":false,\"inspectionSummary\":true}";
    for(int retry=0;retry<2;retry++) http.perform(post(path).header("X-Actor-Id",manager.toString()).contentType("application/json").content(body))
        .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1)).andExpect(jsonPath("$.systemNotices").value(false));
    http.perform(get(path).header("X-Actor-Id",manager.toString())).andExpect(status().isOk())
        .andExpect(jsonPath("$.inspectionSummary").value(true));
    http.perform(post(path).header("X-Actor-Id",manager.toString()).contentType("application/json").content(body.replace("false","true")))
        .andExpect(status().isConflict());
    http.perform(get(path).header("X-Actor-Id",technician.toString())).andExpect(status().isOk())
        .andExpect(jsonPath("$.version").value(0)).andExpect(jsonPath("$.systemNotices").value(true));
  }
  UUID order(UUID author) {
    UUID maker=UUID.randomUUID(),category=UUID.randomUUID(),model=UUID.randomUUID(),equipment=UUID.randomUUID(),order=UUID.randomUUID();
    jdbc.sql("insert into fabricante values (?,?)").params(maker,maker.toString()).update();
    jdbc.sql("insert into categoria_equipamento values (?,?)").params(category,category.toString()).update();
    jdbc.sql("insert into modelo_equipamento values (?,?,?,'Trator')").params(model,maker,category).update();
    jdbc.sql("insert into equipamento values (?,?,'FL-AVISO',true)").params(equipment,model).update();
    jdbc.sql("insert into lotacao_equipamento values (?,?,?,now(),null)").params(UUID.randomUUID(),equipment,front).update();
    jdbc.sql("insert into ordem_servico(id,equipamento_id,frente_trabalho_id,criada_por_id,aberta_em,situacao,versao) values(?,?,?,?,now(),'OPEN',1)").params(order,equipment,front,author).update();
    return order;
  }
  @Test void inboxCountsFiltersAndReadStateAreScopedBeforePaging() throws Exception {
    UUID order=order(technician);
    jdbc.sql("""
        insert into notificacao(id,evento_id,destinatario_id,ordem_servico_id,tipo,motivo,frente_trabalho_id,criticidade,agregado_id,versao_agregado,ocorrido_em)
        select gen_random_uuid(),gen_random_uuid(),?,?,'ServiceOrderCompleted','Inspeção concluída',?,
          case when n=1 then 'CRITICAL' else 'INFO' end,?,n,now() from generate_series(1,105) n
        """).params(manager,order,front,order).update();
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",manager.toString()).param("workFrontId",front.toString()).param("limit","100"))
        .andExpect(status().isOk()).andExpect(header().string("X-Total-Count","105"))
        .andExpect(header().string("X-Unread-Count","105")).andExpect(header().string("X-Has-Next","true"))
        .andExpect(jsonPath("$.length()").value(100));
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",manager.toString()).param("workFrontId",front.toString()).param("offset","100"))
        .andExpect(status().isOk()).andExpect(header().string("X-Has-Next","false")).andExpect(jsonPath("$.length()").value(5));
    var chosen=jdbc.sql("select id from notificacao where criticidade='CRITICAL'").query(UUID.class).single();
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",manager.toString()).param("severity","CRITICAL"))
        .andExpect(status().isOk()).andExpect(header().string("X-Total-Count","1"))
        .andExpect(jsonPath("$[0].id").value(chosen.toString())).andExpect(jsonPath("$[0].severity").value("CRITICAL"));
    for(int replay=0;replay<2;replay++) http.perform(post("/api/v1/notifications/"+chosen+"/read").header("X-Actor-Id",manager.toString())).andExpect(status().isOk());
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",manager.toString()).param("unread","true"))
        .andExpect(status().isOk()).andExpect(header().string("X-Total-Count","104")).andExpect(header().string("X-Unread-Count","104"));
    http.perform(post("/api/v1/notifications/"+chosen+"/read").header("X-Actor-Id",technician.toString())).andExpect(status().isNotFound());
    assertThrows(org.springframework.dao.DataAccessException.class,()->jdbc.sql("update notificacao set lida_em=null where id=?").param(chosen).update());
    jdbc.sql("delete from usuario_frente where usuario_id=?").param(manager).update();
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",manager.toString())).andExpect(status().isOk()).andExpect(header().string("X-Total-Count","0"));
    http.perform(post("/api/v1/notifications/"+chosen+"/read").header("X-Actor-Id",manager.toString())).andExpect(status().isNotFound());
    assertEquals(105L,jdbc.sql("select count(*) from notificacao").query(Long.class).single());
  }
  @Test void summaryUsesCentralOrdersAndTheSavedPreference() throws Exception {
    order(technician);
    String summary="/api/v1/notifications/summary";
    http.perform(get(summary).header("X-Actor-Id",manager.toString()).param("workFrontId",front.toString()))
        .andExpect(status().isOk()).andExpect(jsonPath("$.enabled").value(false)).andExpect(jsonPath("$.openOrders").value(org.hamcrest.Matchers.nullValue()));
    http.perform(post("/api/v1/notifications/preferences").header("X-Actor-Id",manager.toString()).contentType("application/json")
        .content("{\"expectedVersion\":0,\"systemNotices\":true,\"inspectionSummary\":true}")).andExpect(status().isOk());
    http.perform(get(summary).header("X-Actor-Id",manager.toString()).param("workFrontId",front.toString()))
        .andExpect(status().isOk()).andExpect(jsonPath("$.enabled").value(true)).andExpect(jsonPath("$.openOrders").value(1))
        .andExpect(jsonPath("$.completedOrders").value(0)).andExpect(jsonPath("$.asOf").isNotEmpty());
  }

  @Autowired com.asagitech.management.notifications.application.NotificationInbox inbox;
  @Autowired tools.jackson.databind.ObjectMapper json;
  @Autowired com.asagitech.management.documents.application.ReportService reports;
  @Test void legacyEventsDoNotReconstructAudienceOrOccurrenceTime() throws Exception {
    UUID order=order(technician);
    var listener=new com.asagitech.management.notifications.adapters.in.kafka.NotificationListener(inbox,json);
    var opened=Map.of("eventId",UUID.randomUUID(),"orderId",order,"actorId",technician,
        "version",1,"type","ServiceOrderOpened");
    var completed=Map.of("eventId",UUID.randomUUID(),"orderId",order,"actorId",technician,
        "version",2,"type","ServiceOrderCompleted");
    for(var event:List.of(opened,completed)) {
      String content=json.writeValueAsString(event);
      listener.receive(content);
      listener.receive(content);
    }
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",technician.toString()))
        .andExpect(status().isOk()).andExpect(header().string("X-Total-Count","1"))
        .andExpect(jsonPath("$[0].type").value("ServiceOrderOpened"))
        .andExpect(jsonPath("$[0].workFrontId").value(front.toString()))
        .andExpect(jsonPath("$[0].occurredAt").value(org.hamcrest.Matchers.nullValue()))
        .andExpect(jsonPath("$[0].aggregateId").value(org.hamcrest.Matchers.nullValue()));
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",manager.toString()))
        .andExpect(status().isOk()).andExpect(header().string("X-Total-Count","0"));
    assertEquals(2L,jdbc.sql("select count(*) from evento_processado").query(Long.class).single());
  }
  @Test void synchronizationConflictEmitsOnceForTheDeviceOwner() throws Exception {
    UUID order=order(manager),device=UUID.randomUUID(),operation=UUID.randomUUID();
    postAs("/api/v1/sync/devices",manager,"{\"id\":\""+device+"\",\"description\":\"Dispositivo E7\"}");
    String command="{\"deviceId\":\""+device+"\",\"operationId\":\""+operation+"\",\"type\":\"CANCEL_ORDER\",\"payload\":{\"id\":\""+order+"\",\"expectedVersion\":999,\"reason\":\"Cancelamento desatualizado\"}}";
    for(int replay=0;replay<2;replay++) http.perform(post("/api/v1/sync/operations").header("X-Actor-Id",manager.toString()).contentType("application/json").content(command))
        .andExpect(status().isOk()).andExpect(jsonPath("$.state").value("CONFLICT"));
    assertEquals(1L,jdbc.sql("select count(*) from evento_saida where tipo_evento='SYNCHRONIZATION_CONFLICT'").query(Long.class).single());
    var event=jdbc.sql("select conteudo::text from evento_saida where tipo_evento='SYNCHRONIZATION_CONFLICT'").query(String.class).single();
    assertEquals(manager.toString(),json.readTree(event).get("recipientIds").get(0).asText());
    assertEquals(order.toString(),json.readTree(event).get("orderId").asText());
    var listener=new com.asagitech.management.notifications.adapters.in.kafka.NotificationListener(inbox,json);
    listener.receive(event);listener.receive(event);
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",manager.toString())).andExpect(status().isOk()).andExpect(header().string("X-Total-Count","1"));
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",technician.toString())).andExpect(status().isOk()).andExpect(header().string("X-Total-Count","0"));
  }
  @Test void nativeEventKeepsItsAudienceAndIdentityAcrossReplay() throws Exception {
    UUID order=order(technician),event=UUID.randomUUID();
    var body=new LinkedHashMap<String,Object>();body.put("eventId",event);body.put("orderId",order);body.put("actorId",technician);
    body.put("version",2);body.put("type","ServiceOrderCompleted");body.put("recipientIds",List.of(manager));body.put("reason","Conclusão com NC");
    body.put("schemaVersion",1);body.put("aggregateId",order);body.put("workFrontId",front);body.put("severity","CRITICAL");body.put("occurredAt","2026-12-27T10:00:00Z");
    var listener=new com.asagitech.management.notifications.adapters.in.kafka.NotificationListener(inbox,json);
    listener.receive(json.writeValueAsString(body));listener.receive(json.writeValueAsString(body));
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",manager.toString())).andExpect(status().isOk())
        .andExpect(header().string("X-Total-Count","1")).andExpect(jsonPath("$[0].severity").value("CRITICAL"));
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",technician.toString())).andExpect(status().isOk())
        .andExpect(header().string("X-Total-Count","0"));
    body.put("reason","Outro conteúdo com a mesma identidade");
    assertThrows(IllegalArgumentException.class,()->listener.receive(json.writeValueAsString(body)));
    assertEquals(1L,jdbc.sql("select count(*) from evento_processado").query(Long.class).single());
  }

  @Test void businessOwnersPersistConclusionAndCorrectionAudiencesWithTheirFacts() throws Exception {
    UUID order=order(technician),revision=UUID.randomUUID(),template=UUID.randomUUID(),version=UUID.randomUUID(),group=UUID.randomUUID(),item=UUID.randomUUID(),component=UUID.randomUUID(),defect=UUID.randomUUID(),finding=UUID.randomUUID();
    UUID category=jdbc.sql("select m.categoria_id from ordem_servico o join equipamento e on e.id=o.equipamento_id join modelo_equipamento m on m.id=e.modelo_id where o.id=?").param(order).query(UUID.class).single();
    jdbc.sql("insert into modelo_checklist values (?,'Checklist avisos',?)").params(template,category).update();
    jdbc.sql("insert into versao_checklist values (?,?,1,'DRAFT')").params(version,template).update();
    jdbc.sql("insert into grupo_checklist values (?,?,'Geral',1)").params(group,version).update();
    jdbc.sql("insert into item_checklist values (?,?,'01','Freio',1,true,false,true,false)").params(item,group).update();
    jdbc.sql("update versao_checklist set situacao='PUBLISHED' where id=?").param(version).update();
    jdbc.sql("insert into componente values (?,'Freio')").param(component).update();
    jdbc.sql("insert into tipo_defeito values (?,'Vazamento')").param(defect).update();
    postAs("/api/v1/service-orders/"+order+"/revisions",technician,"{\"id\":\""+revision+"\",\"checklistVersionId\":\""+version+"\"}");
    postAs("/api/v1/service-orders/revisions/"+revision+"/answers",technician,"{\"expectedVersion\":1,\"responses\":[{\"itemId\":\""+item+"\",\"condition\":\"NONCONFORMING\",\"observation\":\"Falha E7\"}]}");
    postAs("/api/v1/service-orders/revisions/"+revision+"/seal",technician,"{\"expectedVersion\":2,\"findings\":[{\"id\":\""+finding+"\",\"itemId\":\""+item+"\",\"componentId\":\""+component+"\",\"defectTypeId\":\""+defect+"\",\"severity\":\"CRITICAL\",\"description\":\"Vazamento crítico\"}]}");
    assertEquals(1L,jdbc.sql("select count(*) from evento_saida where tipo_evento='NONCONFORMITY_OPENED'").query(Long.class).single());
    var opened=jdbc.sql("select conteudo::text from evento_saida where tipo_evento='NONCONFORMITY_OPENED'").query(String.class).single();
    assertEquals(manager.toString(),json.readTree(opened).get("recipientIds").get(0).asText());
    assertEquals(finding.toString(),json.readTree(opened).get("nonconformityId").asText());
    postAs("/api/v1/nonconformities/"+finding+"/assign",manager,"{\"expectedVersion\":1,\"responsibleId\":\""+technician+"\",\"deadline\":\"2027-06-01T12:00:00Z\"}");
    var assigned=jdbc.sql("select conteudo::text from evento_saida where tipo_evento='NONCONFORMITY_ASSIGNED'").query(String.class).single();
    assertEquals(technician.toString(),json.readTree(assigned).get("recipientIds").get(0).asText());
    String hash=jdbc.sql("select sha256 from revisao_ordem_servico where id=?").param(revision).query(String.class).single();
    postAs("/api/v1/service-orders/revisions/"+revision+"/confirmations",technician,"{\"hash\":\""+hash+"\",\"intention\":\"Confirmo\"}");
    postAs("/api/v1/service-orders/"+order+"/start",technician,"{\"expectedVersion\":1}");
    postAs("/api/v1/service-orders/"+order+"/complete",technician,"{\"expectedVersion\":2}");
    var completed=jdbc.sql("select conteudo::text from evento_saida where tipo_evento='ServiceOrderCompleted'").query(String.class).single();
    assertEquals(manager.toString(),json.readTree(completed).get("recipientIds").get(0).asText());
    assertEquals("CRITICAL",json.readTree(completed).get("severity").asText());
    assertEquals(revision.toString(),json.readTree(completed).get("revisionId").asText());
    UUID equipment=jdbc.sql("select equipamento_id from ordem_servico where id=?").param(order).query(UUID.class).single();
    long equipmentVersion=jdbc.sql("select versao from equipamento where id=?").param(equipment).query(Long.class).single();
    String block="{\"id\":\""+UUID.randomUUID()+"\",\"expectedEquipmentVersion\":"+equipmentVersion+",\"released\":false,\"reason\":\"Bloqueado para manutenção\"}";
    postAs("/api/v1/service-orders/revisions/"+revision+"/release-decisions",manager,block);
    postAs("/api/v1/service-orders/revisions/"+revision+"/release-decisions",manager,block);
    var blocked=jdbc.sql("select conteudo::text from evento_saida where tipo_evento='EQUIPMENT_BLOCKED'").query(String.class).single();
    assertNotNull(json.readTree(blocked).get("recipientIds"),"Decisão de uso precisa preservar audiência UUID no fato.");
    assertEquals(manager.toString(),json.readTree(blocked).get("recipientIds").get(0).asText());
    assertEquals(revision.toString(),json.readTree(blocked).get("revisionId").asText());
    assertEquals(front.toString(),json.readTree(blocked).get("workFrontId").asText());
    assertEquals("Bloqueado para manutenção",json.readTree(blocked).get("reason").asText());
    jdbc.sql("create function reject_report_event_test() returns trigger language plpgsql as $$ begin if NEW.tipo_evento='REPORT_AVAILABLE' then raise exception 'Falha de outbox simulada'; end if; return NEW; end $$").update();
    jdbc.sql("create trigger reject_report_event_test before insert on evento_saida for each row execute function reject_report_event_test()").update();
    try {
      assertThrows(org.springframework.dao.DataAccessException.class,()->reports.generate(technician.toString(),revision));
      assertEquals(0L,jdbc.sql("select count(*) from relatorio_ordem_servico where revisao_id=?").param(revision).query(Long.class).single());
    } finally {
      jdbc.sql("drop trigger reject_report_event_test on evento_saida").update();
      jdbc.sql("drop function reject_report_event_test()").update();
    }
    postAs("/api/v1/reports/revisions/"+revision,technician,"{}");
    postAs("/api/v1/reports/revisions/"+revision,technician,"{}");
    assertEquals(1L,jdbc.sql("select count(*) from evento_saida where tipo_evento='REPORT_AVAILABLE'").query(Long.class).single());
    var report=jdbc.sql("select conteudo::text from evento_saida where tipo_evento='REPORT_AVAILABLE'").query(String.class).single();
    var reportRecipients=json.readTree(report).get("recipientIds");
    assertEquals(2,reportRecipients.size());
    assertEquals(revision.toString(),json.readTree(report).get("revisionId").asText());
    UUID destination=UUID.randomUUID();
    jdbc.sql("insert into frente_trabalho values (?,'DEST-E7','Destino E7')").param(destination).update();
    jdbc.sql("insert into usuario_frente values (?,?)").params(manager,destination).update();
    long beforeTransfer=jdbc.sql("select versao from equipamento where id=?").param(equipment).query(Long.class).single();
    postAs("/api/v1/catalog/equipment/"+equipment+"/transfer",manager,"{\"expectedVersion\":"+beforeTransfer+",\"workFrontId\":\""+destination+"\",\"reason\":\"Transferência após inspeção\"}");
    postAs("/api/v1/service-orders/revisions/"+revision+"/release-decisions",manager,"{\"id\":\""+UUID.randomUUID()+"\",\"expectedEquipmentVersion\":"+(beforeTransfer+1)+",\"released\":false,\"reason\":\"Bloqueio na frente de destino\"}");
    var destinationBlock=jdbc.sql("select conteudo::text from evento_saida where tipo_evento='EQUIPMENT_BLOCKED' and conteudo->>'workFrontId'=?").param(destination.toString()).query(String.class).single();
    var listener=new com.asagitech.management.notifications.adapters.in.kafka.NotificationListener(inbox,json);
    for(var value:List.of(opened,assigned,completed,blocked,report,destinationBlock)) {listener.receive(value);listener.receive(value);}
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",manager.toString())).andExpect(status().isOk()).andExpect(header().string("X-Total-Count","5"));
    http.perform(get("/api/v1/notifications").header("X-Actor-Id",technician.toString())).andExpect(status().isOk()).andExpect(header().string("X-Total-Count","2"));
  }
  void postAs(String path,UUID actor,String body) throws Exception {
    http.perform(post(path).header("X-Actor-Id",actor.toString()).contentType("application/json").content(body)).andExpect(status().isOk());
  }

}
