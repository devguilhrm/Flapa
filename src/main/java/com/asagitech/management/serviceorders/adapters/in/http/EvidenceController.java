package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.platform.api.HttpActor;
import com.asagitech.management.serviceorders.application.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.io.IOException;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.http.*;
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

  public record Remove(@Positive long expectedVersion, @NotBlank @Size(max = 4000) String reason) {}

  @PostMapping("/revisions/{revisionId}/evidence/{id}/remove")
  @Operation(summary = "Retirar evidência do rascunho preservando bytes e histórico")
  public EvidenceService.RemovalResult remove(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID revisionId,
      @PathVariable UUID id,
      @Valid @RequestBody Remove command) {
    return evidence.remove(
        actor.subject(), revisionId, id, command.expectedVersion(), command.reason());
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
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity,
      @PathVariable UUID revisionId,
      @PathVariable UUID itemId,
      @RequestParam UUID id,
      @RequestParam long expectedVersion,
      @RequestParam MultipartFile file)
      throws IOException {
    return evidence.upload(
        identity.subject(),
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
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor identity, @PathVariable UUID id) {
    var file = evidence.download(identity.subject(), id);
    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType(file.contentType()))
        .header(
            HttpHeaders.CONTENT_DISPOSITION,
            ContentDisposition.attachment().filename(file.id().toString()).build().toString())
        .header("X-Content-Type-Options", "nosniff")
        .body(file.content());
  }
}
