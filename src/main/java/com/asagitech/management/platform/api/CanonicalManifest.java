package com.asagitech.management.platform.api;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;

public record CanonicalManifest(String content, String hash) {
  public List<String> fields() {
    byte[] bytes = content.getBytes(StandardCharsets.UTF_8);
    byte[] header = "FLAPA-MANIFEST-1\n".getBytes(StandardCharsets.UTF_8);
    if (!content.startsWith("FLAPA-MANIFEST-1\n"))
      throw new IllegalArgumentException("Formato de manifesto inválido.");
    int position = header.length;
    var fields = new ArrayList<String>();
    while (position < bytes.length) {
      int colon = position;
      while (colon < bytes.length && bytes[colon] != ':') colon++;
      if (colon == bytes.length || colon == position)
        throw new IllegalArgumentException("Comprimento ausente.");
      int length =
          Integer.parseInt(
              new String(bytes, position, colon - position, StandardCharsets.US_ASCII));
      long endLong = (long) colon + 1 + length;
      if (endLong >= bytes.length || length < 0)
        throw new IllegalArgumentException("Manifesto truncado.");
      int end = (int) endLong;
      if (length < 0 || end >= bytes.length || bytes[end] != '\n')
        throw new IllegalArgumentException("Manifesto truncado.");
      fields.add(new String(bytes, colon + 1, length, StandardCharsets.UTF_8));
      position = end + 1;
    }
    return List.copyOf(fields);
  }

  public static CanonicalManifest from(List<String> fields) {
    var content = new StringBuilder("FLAPA-MANIFEST-1\n");
    for (String field : fields) {
      String value = field == null ? "" : field;
      content
          .append(value.getBytes(StandardCharsets.UTF_8).length)
          .append(':')
          .append(value)
          .append('\n');
    }
    try {
      byte[] digest =
          MessageDigest.getInstance("SHA-256")
              .digest(content.toString().getBytes(StandardCharsets.UTF_8));
      return new CanonicalManifest(content.toString(), HexFormat.of().formatHex(digest));
    } catch (NoSuchAlgorithmException error) {
      throw new IllegalStateException(error);
    }
  }
}
