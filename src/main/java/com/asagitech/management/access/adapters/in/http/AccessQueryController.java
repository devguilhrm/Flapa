package com.asagitech.management.access.adapters.in.http;

import com.asagitech.management.access.application.AccessDirectory;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class AccessQueryController {
  private final AccessDirectory queries;

  public AccessQueryController(AccessDirectory queries) {
    this.queries = queries;
  }

  @GetMapping("/work-fronts")
  @Operation(
      summary = "Listar frentes autorizadas",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<Map<String, Object>> fronts(@AuthenticationPrincipal Jwt identity) {
    return queries.workFronts(identity.getSubject());
  }

  @GetMapping("/users")
  @Operation(
      summary = "Listar responsáveis ativos da frente",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  public List<Map<String, Object>> users(
      @AuthenticationPrincipal Jwt identity, @RequestParam UUID workFrontId) {
    return queries.users(identity.getSubject(), workFrontId);
  }
}
