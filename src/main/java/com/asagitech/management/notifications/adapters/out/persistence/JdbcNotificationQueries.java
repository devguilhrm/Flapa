package com.asagitech.management.notifications.adapters.out.persistence;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.notifications.application.*;
import com.asagitech.management.platform.api.BusinessException;
import java.time.Clock;
import java.sql.Timestamp;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.*;

@Repository @Profile("!base")
public class JdbcNotificationQueries implements NotificationQueries {
  private final JdbcClient jdbc;
  private final AccessPolicy access;
  private final NotificationPreferenceStore preferences;
  private final Clock clock;
  public JdbcNotificationQueries(JdbcClient jdbc,AccessPolicy access,NotificationPreferenceStore preferences,Clock clock) {
    this.jdbc=jdbc;this.access=access;this.preferences=preferences;this.clock=clock;
  }
  private static final String SCOPE=" where n.destinatario_id=:actor and exists(select 1 from usuario_frente f where f.usuario_id=n.destinatario_id and f.frente_trabalho_id=n.frente_trabalho_id)";
  @Override @Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
  public NotificationPage search(String subject,NotificationFilter filter) {
    UUID actor=access.actor(subject);
    var params=new HashMap<String,Object>();params.put("actor",actor);
    String scope=SCOPE;
    if(filter.workFrontId()!=null) {access.requireWorkFront(actor,filter.workFrontId());scope+=" and n.frente_trabalho_id=:front";params.put("front",filter.workFrontId());}
    long unread=jdbc.sql("select count(*) from notificacao n"+scope+" and n.lida_em is null").params(params).query(Long.class).single();
    String where=scope;
    if(filter.unread()!=null)where+=filter.unread()?" and n.lida_em is null":" and n.lida_em is not null";
    if(filter.type()!=null) {where+=" and n.tipo=:type";params.put("type",filter.type());}
    if(filter.severity()!=null) {where+=" and n.criticidade=:severity";params.put("severity",filter.severity());}
    if(filter.from()!=null) {where+=" and coalesce(n.ocorrido_em,n.criada_em)>=:from";params.put("from",Timestamp.from(filter.from()));}
    if(filter.to()!=null) {where+=" and coalesce(n.ocorrido_em,n.criada_em)<:to";params.put("to",Timestamp.from(filter.to()));}
    long total=jdbc.sql("select count(*) from notificacao n"+where).params(params).query(Long.class).single();
    var items=jdbc.sql("""
        select n.id,n.ordem_servico_id as "orderId",n.agendamento_id as "scheduleId",n.motivo as reason,
          n.tipo as type,n.criada_em as "createdAt",n.lida_em as "readAt",n.frente_trabalho_id as "workFrontId",
          n.nao_conformidade_id as "nonconformityId",n.revisao_id as "revisionId",n.criticidade as severity,
          n.agregado_id as "aggregateId",n.versao_agregado as "aggregateVersion",n.ocorrido_em as "occurredAt"
        from notificacao n
        """+where+" order by coalesce(n.ocorrido_em,n.criada_em) desc,n.id limit :limit offset :offset")
        .params(params).param("limit",filter.limit()).param("offset",filter.offset()).query().listOfRows();
    return new NotificationPage(items,total,unread,filter.limit(),filter.offset());
  }
  @Override public void markRead(String subject,UUID id) {
    int updated=jdbc.sql("update notificacao n set lida_em=coalesce(lida_em,now()) where n.id=:id and n.destinatario_id=:actor and exists(select 1 from usuario_frente f where f.usuario_id=n.destinatario_id and f.frente_trabalho_id=n.frente_trabalho_id)")
        .param("id",id).param("actor",access.actor(subject)).update();
    if(updated==0)throw new BusinessException(BusinessException.Kind.NOT_FOUND,"NOTIFICATION_NOT_FOUND","Notificação não encontrada.");
  }
  @Override @Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
  public InspectionSummary summary(String subject,UUID front) {
    UUID actor=access.actor(subject);access.requireWorkFront(actor,front);
    var now=clock.instant();
    if(!preferences.read(actor).inspectionSummary())return new InspectionSummary(false,now,null,null,null,null);
    String owner=access.manages(actor)?"":" and coalesce(o.responsavel_id,o.criada_por_id)=:actor";
    var params=new HashMap<String,Object>();params.put("front",front);if(!owner.isEmpty())params.put("actor",actor);
    return jdbc.sql("""
        select count(*) filter(where o.situacao='OPEN') as open,
          count(*) filter(where o.situacao='IN_PROGRESS') as in_progress,
          count(*) filter(where o.situacao='COMPLETED') as completed,
          count(*) filter(where o.situacao<>'CANCELLED' and exists(select 1 from nao_conformidade n
            join resposta_ordem_servico a on a.id=n.resposta_origem_id join revisao_ordem_servico r on r.id=a.revisao_id
            where r.ordem_servico_id=o.id)) as with_nc
        from ordem_servico o where o.frente_trabalho_id=:front
        """+owner).params(params).query((row,index)->new InspectionSummary(true,now,row.getLong("open"),row.getLong("in_progress"),row.getLong("completed"),row.getLong("with_nc"))).single();
  }
}
