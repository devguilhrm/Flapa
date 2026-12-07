package com.asagitech.management.serviceorders.api;

public interface OrderOperationExecutor {
  String execute(String subject, String type, String payload);

  void authorizeReplay(String subject, String type, String payload);
}
