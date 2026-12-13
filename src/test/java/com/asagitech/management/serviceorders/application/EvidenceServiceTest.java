package com.asagitech.management.serviceorders.application;

import static org.junit.jupiter.api.Assertions.*;

import com.asagitech.management.platform.api.BusinessException;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class EvidenceServiceTest {
  @Test
  void rejectsInvalidImageEvenOutsideHttp() {
    var file =
        new EvidenceFile(
            new UUID(0, 1),
            new UUID(0, 2),
            new UUID(0, 3),
            "foto.png",
            "image/png",
            null,
            new byte[] {1, 2, 3});
    var service = new EvidenceService(null, null, null, null);
    var error =
        assertThrows(
            BusinessException.class,
            () -> service.upload("ator", file.revisionId(), file.itemId(), 1, file));
    assertEquals("INVALID_IMAGE", error.code());
  }

  @Test
  void filePreservesBytesAfterCallerMutatesArrays() {
    byte[] bytes = {1, 2, 3};
    var file =
        new EvidenceFile(
            new UUID(0, 1), new UUID(0, 2), new UUID(0, 3), "foto.png", "image/png", null, bytes);
    bytes[0] = 9;
    file.content()[1] = 9;
    assertArrayEquals(new byte[] {1, 2, 3}, file.content());
  }
}
