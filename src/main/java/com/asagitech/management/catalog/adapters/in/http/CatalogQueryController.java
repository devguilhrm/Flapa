package com.asagitech.management.catalog.adapters.in.http;

import com.asagitech.management.catalog.api.CatalogQueries;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class CatalogQueryController {
  private final CatalogQueries queries;

  public CatalogQueryController(CatalogQueries queries) {
    this.queries = queries;
  }

  @GetMapping("/work-fronts")
  public List<Map<String, Object>> fronts(@AuthenticationPrincipal Jwt identity) {
    return queries.workFronts(identity.getSubject());
  }

  @GetMapping("/equipment")
  public List<Map<String, Object>> equipment(
      @AuthenticationPrincipal Jwt identity,
      @RequestParam UUID workFrontId,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    return queries.equipment(identity.getSubject(), workFrontId, limit, offset);
  }

  @GetMapping("/equipment/{id}/checklists")
  public List<Map<String, Object>> checklists(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    return queries.checklists(identity.getSubject(), id);
  }

  @GetMapping("/equipment/{id}/checklists/{version}")
  public Map<String, Object> checklist(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID id, @PathVariable UUID version) {
    return queries.checklist(identity.getSubject(), id, version);
  }

  @GetMapping("/{kind:components|defect-types}")
  public List<Map<String, Object>> classifications(
      @AuthenticationPrincipal Jwt identity, @PathVariable String kind) {
    return queries.classifications(identity.getSubject(), kind);
  }

  @GetMapping("/users")
  public List<Map<String, Object>> users(
      @AuthenticationPrincipal Jwt identity, @RequestParam UUID workFrontId) {
    return queries.users(identity.getSubject(), workFrontId);
  }
}
