package com.asagitech.management.access.configuration;
import com.asagitech.management.access.application.*;
import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.TransactionRunner;
import org.springframework.context.annotation.*;
@Configuration
@Profile("!base")
public class AccessConfiguration {
  @Bean AccessAdministrationService accessAdministrationService(AccessAdministration repository,AccessPolicy access,TransactionRunner transactions) {
    return new AccessAdministrationService(repository,access,transactions);
  }
}
