package com.asagitech.management.notifications.adapters.out.persistence;

import com.asagitech.management.notifications.application.*;
import java.sql.Timestamp;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository @Profile("!base")
public class JdbcNotificationPreferences implements NotificationPreferenceStore {
  private final JdbcClient jdbc;
  public JdbcNotificationPreferences(JdbcClient jdbc) {this.jdbc=jdbc;}
  @Override public NotificationSettings read(UUID actor) {
    return jdbc.sql("select * from preferencia_notificacao where usuario_id=?").param(actor)
        .query((row,index)->new NotificationSettings(row.getLong("versao"),row.getBoolean("avisos_sistema"),row.getBoolean("resumo_inspecoes"),row.getTimestamp("atualizada_em").toInstant()))
        .optional().orElseGet(NotificationSettings::defaults);
  }
  @Override public boolean save(UUID actor,long version,NotificationSettings s) {
    if(version==0)return jdbc.sql("insert into preferencia_notificacao values(?,?,?,?,?) on conflict do nothing")
        .params(actor,s.systemNotices(),s.inspectionSummary(),s.version(),Timestamp.from(s.updatedAt())).update()==1;
    return jdbc.sql("update preferencia_notificacao set avisos_sistema=?,resumo_inspecoes=?,versao=?,atualizada_em=? where usuario_id=? and versao=?")
        .params(s.systemNotices(),s.inspectionSummary(),s.version(),Timestamp.from(s.updatedAt()),actor,version).update()==1;
  }
}
