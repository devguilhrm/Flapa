package com.asagitech.management.platform.http;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {
  @GetMapping("/api/v1/health")
  public Map<String, String> getHealth() {
    return Map.of("situacao", "disponivel", "servico", "gestao-ordens-servico");
  }
}
