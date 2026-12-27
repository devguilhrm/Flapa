package com.asagitech.management.notifications.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.*;
import java.time.Clock;

public class NotificationPreferences {
  private final NotificationPreferenceStore store;
  private final AccessPolicy access;
  private final TransactionRunner transactions;
  private final Clock clock;
  public NotificationPreferences(NotificationPreferenceStore store, AccessPolicy access, TransactionRunner transactions, Clock clock) {
    this.store=store;this.access=access;this.transactions=transactions;this.clock=clock;
  }
  public NotificationSettings get(String subject) {return store.read(access.actor(subject));}
  public NotificationSettings save(String subject,long version,boolean notices,boolean summary) {
    return transactions.execute(()->{
      var actor=access.actor(subject);
      var next=new NotificationSettings(version+1,notices,summary,clock.instant());
      if(store.save(actor,version,next))return next;
      var current=store.read(actor);
      if(current.version()==version+1 && current.systemNotices()==notices && current.inspectionSummary()==summary)return current;
      throw new BusinessException(BusinessException.Kind.CONFLICT,"VERSION_CONFLICT","As preferências foram alteradas em outra sessão. Consulte antes de salvar.");
    });
  }
}
