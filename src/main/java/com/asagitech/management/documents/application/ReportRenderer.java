package com.asagitech.management.documents.application;

public interface ReportRenderer {
  byte[] render(ReportRepository.Source source);
}
