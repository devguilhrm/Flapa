package com.asagitech.management.notifications.adapters.out.persistence;

import com.asagitech.management.notifications.application.*;
import com.asagitech.management.platform.api.TransactionRunner;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.Timestamp;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.ObjectMapper;

@Repository @Profile("!base")
public class JdbcNotificationInbox implements NotificationInbox {
  private final JdbcClient jdbc;
  private final TransactionRunner transactions;
  private final ObjectMapper json;
  public JdbcNotificationInbox(JdbcClient jdbc,TransactionRunner transactions,ObjectMapper json) {
    this.jdbc=jdbc;this.transactions=transactions;this.json=json;
  }
  @Override public void receive(NotificationEvent event) {
    Objects.requireNonNull(event.eventId());Objects.requireNonNull(event.actorId());Objects.requireNonNull(event.type());
    if((event.orderId()==null)==(event.scheduleId()==null)||event.version()<1
        || event.schemaVersion()!=null&&event.schemaVersion()!=1)throw new IllegalArgumentException("Evento de notificação inválido ou versão incompatível.");
    String fingerprint;
    try {fingerprint=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(json.writeValueAsString(event).getBytes(StandardCharsets.UTF_8)));}
    catch(java.security.NoSuchAlgorithmException e) {throw new IllegalStateException(e);}
    transactions.execute(()->{
      int inserted=jdbc.sql("insert into evento_processado(consumidor,evento_id,conteudo_sha256) values('notification-inbox',?,?) on conflict do nothing")
          .params(event.eventId(),fingerprint).update();
      if(inserted==0) {
        var previous=jdbc.sql("select conteudo_sha256 from evento_processado where consumidor='notification-inbox' and evento_id=?").param(event.eventId()).query(String.class).optional();
        if(previous.isPresent()&&!previous.get().equals(fingerprint))throw new IllegalArgumentException("Identidade de evento reutilizada com outro conteúdo.");
        return null;
      }
      String source=event.scheduleId()!=null?"select frente_trabalho_id from agendamento_ordem_servico where id=?":"select frente_trabalho_id from ordem_servico where id=?";
      UUID origin=event.scheduleId()!=null?event.scheduleId():event.orderId();
      UUID front=jdbc.sql(source).param(origin).query(UUID.class).optional().orElseThrow(()->new IllegalArgumentException("Origem do aviso não encontrada."));
      if(Set.of("EQUIPMENT_RELEASED","EQUIPMENT_BLOCKED").contains(event.type())&&event.aggregateId()!=null&&event.recipientIds()!=null) {
        front=jdbc.sql("""
            select l.frente_trabalho_id from liberacao_equipamento l
            join revisao_ordem_servico r on r.id=l.revisao_id
            where l.equipamento_id=? and l.versao_equipamento=? and l.revisao_id=?
            and r.ordem_servico_id=? and l.liberado=?
            """).params(event.aggregateId(),event.version(),event.revisionId(),event.orderId(),event.type().equals("EQUIPMENT_RELEASED"))
            .query(UUID.class).optional().orElseThrow(()->new IllegalArgumentException("Decisão de uso do evento incompatível com a origem."));
      }
      if(event.workFrontId()!=null&&!front.equals(event.workFrontId()))throw new IllegalArgumentException("Frente do evento incompatível com a origem.");
      if(event.revisionId()!=null&&!jdbc.sql("select exists(select 1 from revisao_ordem_servico where id=? and ordem_servico_id=?)").params(event.revisionId(),event.orderId()).query(Boolean.class).single())throw new IllegalArgumentException("Revisão do evento incompatível com a origem.");
      if(event.nonconformityId()!=null&&!jdbc.sql("select exists(select 1 from nao_conformidade n join resposta_ordem_servico a on a.id=n.resposta_origem_id join revisao_ordem_servico r on r.id=a.revisao_id where n.id=? and r.ordem_servico_id=?)").params(event.nonconformityId(),event.orderId()).query(Boolean.class).single())throw new IllegalArgumentException("NC do evento incompatível com a origem.");
      List<UUID> recipients=event.recipientIds();
      // Compatibilidade dos eventos antigos; os novos fatos operacionais trazem sua audiência congelada.
      if(recipients==null)recipients=event.type().equals("ServiceOrderOpened")?List.of(event.actorId()):List.of();
      if(recipients.isEmpty())return null;
      String severity=event.severity()==null?"INFO":event.severity();
      if(!Set.of("INFO","LOW","MEDIUM","HIGH","CRITICAL").contains(severity))throw new IllegalArgumentException("Criticidade inválida no evento.");
      jdbc.sql("""
          insert into notificacao(id,evento_id,destinatario_id,ordem_servico_id,agendamento_id,tipo,motivo,
            frente_trabalho_id,nao_conformidade_id,revisao_id,criticidade,agregado_id,versao_agregado,ocorrido_em)
          select gen_random_uuid(),:event,u.id,:order,:schedule,:type,:reason,:front,:nc,:revision,:severity,:aggregate,:version,:occurred
          from usuario u join usuario_frente f on f.usuario_id=u.id and f.frente_trabalho_id=:front
          where u.id in (:recipients) and u.ativo on conflict(evento_id,destinatario_id) do nothing
          """).param("event",event.eventId()).param("order",event.orderId()).param("schedule",event.scheduleId())
          .param("type",event.type()).param("reason",event.reason()).param("front",front).param("nc",event.nonconformityId())
          .param("revision",event.revisionId()).param("severity",severity).param("aggregate",event.aggregateId())
          .param("version",event.version()).param("occurred",event.occurredAt()==null?null:Timestamp.from(event.occurredAt()))
          .param("recipients",recipients).update();
      return null;
    });
  }
}
