package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.serviceorders.application.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.io.IOException;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@Tag(name = "Evidências")
@RestController
@Profile("!base")
@RequestMapping("/api/v1/service-orders")
public class EvidenceController {
  private final EvidenceService evidence;

  public EvidenceController(EvidenceService evidence) {
    this.evidence = evidence;
  }

  @PostMapping(
      value = "/revisions/{revisionId}/items/{itemId}/evidence",
      consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  @Operation(
      summary = "Enviar imagem PNG ou JPEG verificada",
      description =
          "Requer escopo orders:write e autorização contextual quando aplicável. Imagem de até 10"
              + " MB e 25 megapixels. Mesmo UUID com bytes e alvo iguais permite reenvio.")
  public RevisionDetails upload(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID revisionId,
      @PathVariable UUID itemId,
      @RequestParam UUID id,
      @RequestParam long expectedVersion,
      @RequestParam MultipartFile file)
      throws IOException {
    return evidence.upload(
        identity.getSubject(),
        revisionId,
        itemId,
        expectedVersion,
        new EvidenceFile(
            id,
            revisionId,
            itemId,
            file.getOriginalFilename(),
            file.getContentType(),
            null,
            file.getBytes()));
  }

  @GetMapping("/evidence/{id}")
  @Operation(
      summary = "Baixar evidência autorizada",
      description = "Requer escopo orders:read e autorização contextual quando aplicável.")
  @ApiResponse(
      responseCode = "200",
      description = "Arquivo preservado",
      content = {
        @Content(mediaType = "image/jpeg", schema = @Schema(type = "string", format = "binary")),
        @Content(mediaType = "image/png", schema = @Schema(type = "string", format = "binary"))
      })
  public ResponseEntity<byte[]> download(
      @AuthenticationPrincipal Jwt identity, @PathVariable UUID id) {
    var file = evidence.download(identity.getSubject(), id);
    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType(file.contentType()))
        .header(
            HttpHeaders.CONTENT_DISPOSITION,
            ContentDisposition.attachment().filename(file.id().toString()).build().toString())
        .header("X-Content-Type-Options", "nosniff")
        .body(file.content());
  }
}
