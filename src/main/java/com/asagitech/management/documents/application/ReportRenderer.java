package com.asagitech.management.documents.application;

public interface ReportRenderer {
  byte[] render(com.asagitech.management.serviceorders.api.DocumentSource.Snapshot source);
}
