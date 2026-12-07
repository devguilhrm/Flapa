package com.asagitech.management.platform;

import static org.junit.jupiter.api.Assertions.*;

import com.asagitech.management.platform.api.CanonicalManifest;
import java.util.List;
import org.junit.jupiter.api.Test;

class CanonicalManifestTest {
  @Test
  void preservesUtf8AndEmbeddedSeparators() {
    var fields = List.of("Ordem de serviço", "observação: linha 1\nlinha 2", "");
    var manifest = CanonicalManifest.from(fields);
    assertEquals(fields, manifest.fields());
    assertEquals(manifest, CanonicalManifest.from(fields));
    assertNotEquals(manifest.hash(), CanonicalManifest.from(List.of("outro conteúdo")).hash());
  }

  @Test
  void rejectsTruncatedManifest() {
    assertThrows(
        IllegalArgumentException.class,
        () -> new CanonicalManifest("FLAPA-MANIFEST-1\n50:abc\n", "").fields());
  }
}
