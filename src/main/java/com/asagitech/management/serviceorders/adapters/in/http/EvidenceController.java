package com.asagitech.management.serviceorders.adapters.in.http;

import com.asagitech.management.platform.api.BusinessException;
import com.asagitech.management.serviceorders.application.*;
import java.io.IOException;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.springframework.context.annotation.Profile;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/service-orders")
public class EvidenceController {
  private final EvidenceService evidence;

  public EvidenceController(EvidenceService evidence) {
    this.evidence = evidence;
  }

  @PostMapping("/revisions/{revisionId}/items/{itemId}/evidence")
  public RevisionDetails upload(
      @AuthenticationPrincipal Jwt identity,
      @PathVariable UUID revisionId,
      @PathVariable UUID itemId,
      @RequestParam UUID id,
      @RequestParam long expectedVersion,
      @RequestParam MultipartFile file)
      throws IOException {
    if (file.isEmpty() || file.getSize() > 10 * 1024 * 1024) throw invalidImage();
    String mime;
    try (var stream = ImageIO.createImageInputStream(file.getInputStream())) {
      var readers = ImageIO.getImageReaders(stream);
      if (!readers.hasNext()) throw invalidImage();
      var reader = readers.next();
      try {
        reader.setInput(stream);
        String format = reader.getFormatName().toLowerCase(java.util.Locale.ROOT);
        if (!format.equals("png") && !format.equals("jpeg")) throw invalidImage();
        if ((long) reader.getWidth(0) * reader.getHeight(0) > 25_000_000) throw invalidImage();
        reader.read(0);
        mime = format.equals("png") ? "image/png" : "image/jpeg";
      } finally {
        reader.dispose();
      }
    } catch (IOException error) {
      throw invalidImage();
    }
    return evidence.upload(
        identity.getSubject(),
        revisionId,
        itemId,
        expectedVersion,
        new EvidenceFile(
            id, revisionId, itemId, file.getOriginalFilename(), mime, null, file.getBytes()));
  }

  @GetMapping("/evidence/{id}")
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

  private BusinessException invalidImage() {
    return new BusinessException(
        BusinessException.Kind.INVALID,
        "INVALID_IMAGE",
        "Envie uma imagem PNG ou JPEG válida de até 25 megapixels.");
  }
}
