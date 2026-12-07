package com.asagitech.management.documents.adapters.in.http;

import com.asagitech.management.documents.application.ReportService;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/reports")
public class ReportController {
  public record ReportDetails(UUID id, UUID revisionId, String template, String hash) {}

  private final ReportService reports;

  public ReportController(ReportService reports) {
    this.reports = reports;
  }

  @PostMapping("/revisions/{revisionId}")
  public ReportDetails generate(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID revisionId) {
    var report = reports.generate(identity.getSubject(), revisionId);
    return new ReportDetails(report.id(), report.revisionId(), report.template(), report.hash());
  }

  @GetMapping("/{id}/file")
  public ResponseEntity<byte[]> file(@AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    var report = reports.download(identity.getSubject(), id);
    return ResponseEntity.ok()
        .contentType(MediaType.APPLICATION_PDF)
        .cacheControl(CacheControl.noStore())
        .header(
            HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=service-order-" + id + ".pdf")
        .header("X-Content-SHA256", report.hash())
        .body(report.content());
  }
}
