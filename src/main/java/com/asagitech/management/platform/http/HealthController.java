package com.asagitech.management.platform.http;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Disponibilidade")
@RestController
public class HealthController {
  @GetMapping("/api/v1/health")
  @Operation(
      summary = "Consultar disponibilidade do processo",
      description = "Acesso público. Informa somente a disponibilidade do processo.")
  public Map<String, String> getHealth() {
    return Map.of("situacao", "disponivel", "servico", "gestao-ordens-servico");
  }
}
