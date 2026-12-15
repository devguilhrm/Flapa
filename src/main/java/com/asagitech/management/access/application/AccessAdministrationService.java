package com.asagitech.management.access.application;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.TransactionRunner;
import java.util.UUID;

public class AccessAdministrationService {
  private final AccessAdministration repository;
  private final AccessPolicy access;
  private final TransactionRunner transactions;
  public AccessAdministrationService(AccessAdministration repository, AccessPolicy access, TransactionRunner transactions) {
    this.repository=repository; this.access=access; this.transactions=transactions;
  }
  public void createUser(String subject, AccessAdministration.User user) {
    transactions.execute(() -> {
      UUID actor=access.actor(subject);
      access.requireManager(actor);
      if(user.workFrontId()!=null) access.requireWorkFront(actor,user.workFrontId());
      repository.createUser(user);
      if(user.workFrontId()!=null) repository.grantWorkFront(user.id(),user.workFrontId());
      return null;
    });
  }
  public void createWorkFront(String subject, AccessAdministration.WorkFront front) {
    transactions.execute(() -> {
      UUID actor=access.actor(subject);
      access.requireManager(actor);
      if(repository.createWorkFront(front)) repository.grantWorkFront(actor,front.id());
      else access.requireWorkFront(actor,front.id());
      return null;
    });
  }
  public void grantWorkFront(String subject, UUID user, UUID front) {
    transactions.execute(() -> {
      UUID actor=access.actor(subject);
      access.requireManager(actor);
      access.requireWorkFront(actor,front);
      repository.grantWorkFront(user,front);
      return null;
    });
  }
}
