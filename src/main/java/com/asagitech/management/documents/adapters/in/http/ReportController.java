package com.asagitech.management.documents.adapters.in.http;

import com.asagitech.management.documents.application.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Relatórios")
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
  @Operation(
      summary = "Emitir PDF da revisão confirmada",
      description = "Requer escopo orders:write e autorização contextual quando aplicável.")
  public ReportDetails generate(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID revisionId) {
    var report = reports.generate(identity.getSubject(), revisionId);
    return new ReportDetails(report.id(), report.revisionId(), report.template(), report.hash());
  }

  @GetMapping("/{id}/file")
  @Operation(
      summary = "Baixar PDF preservado",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  @ApiResponse(
      responseCode = "200",
      description = "Arquivo preservado",
      content =
          @Content(
              mediaType = "application/pdf",
              schema = @Schema(type = "string", format = "binary")))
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
