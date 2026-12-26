package com.asagitech.management.platform.api;

import java.io.*;
import java.util.*;
import javax.imageio.ImageIO;

/** Verifica os bytes de fotos de inspeção e correção antes da persistência. */
public final class ImageVerification {
  private ImageVerification() {}
  public static String mediaType(byte[] content) {
    if (content == null || content.length == 0 || content.length > 10 * 1024 * 1024) throw invalid();
    try (var stream = ImageIO.createImageInputStream(new ByteArrayInputStream(content))) {
      var readers = ImageIO.getImageReaders(stream);
      if (!readers.hasNext()) throw invalid();
      var reader = readers.next();
      try {
        reader.setInput(stream);
        String format = reader.getFormatName().toLowerCase(Locale.ROOT);
        if (!Set.of("png", "jpeg").contains(format)
            || (long)reader.getWidth(0)*reader.getHeight(0)>25_000_000) throw invalid();
        reader.read(0);
        return format.equals("png") ? "image/png" : "image/jpeg";
      } finally { reader.dispose(); }
    } catch (IOException error) { throw invalid(); }
  }
  private static BusinessException invalid() {
    return new BusinessException(BusinessException.Kind.INVALID, "INVALID_IMAGE",
        "Envie uma imagem PNG ou JPEG válida de até 10 MB e 25 megapixels.");
  }
}
