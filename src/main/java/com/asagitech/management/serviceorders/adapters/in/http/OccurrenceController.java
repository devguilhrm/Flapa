package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;
import com.asagitech.management.serviceorders.application.*;
import io.swagger.v3.oas.annotations.Operation;
import java.time.Instant;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/service-orders/occurrences")
public class OccurrenceController {
  private final OccurrenceSearch search;

  public OccurrenceController(OccurrenceSearch search) {
    this.search = search;
  }

  @GetMapping
  @Operation(summary = "Consultar ocorrências por resposta e revisão, com NC vinculada opcional")
  public ResponseEntity<List<OccurrenceRepository.Entry>> list(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @RequestParam UUID workFrontId,
      @RequestParam(required = false) UUID equipmentId,
      @RequestParam(required = false) String status,
      @RequestParam(required = false) String severity,
      @RequestParam(required = false) String q,
      @RequestParam(required = false) Instant from,
      @RequestParam(required = false) Instant to,
      @RequestParam(defaultValue = "100") int limit,
      @RequestParam(defaultValue = "0") int offset) {
    var page =
        search.search(
            actor.subject(),
            workFrontId,
            new OccurrenceRepository.Filter(
                equipmentId, status, severity, q, from, to, limit, offset));
    return ResponseEntity.ok()
        .header("X-Total-Count", Long.toString(page.total()))
        .header("X-Limit", Integer.toString(page.limit()))
        .header("X-Offset", Integer.toString(page.offset()))
        .header("X-Has-Next", Boolean.toString(page.hasNext()))
        .body(page.items());
  }
}
