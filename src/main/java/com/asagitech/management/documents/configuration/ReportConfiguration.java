package com.asagitech.management.documents.configuration;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.documents.application.*;
import org.springframework.context.annotation.*;

@Configuration
@Profile("!base")
public class ReportConfiguration {
  @Bean
  ReportService reports(ReportRepository repository, ReportRenderer renderer, AccessPolicy access) {
    return new ReportService(repository, renderer, access);
  }
}
