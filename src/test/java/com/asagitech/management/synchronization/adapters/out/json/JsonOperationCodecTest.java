package com.asagitech.management.synchronization.adapters.out.json;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

class JsonOperationCodecTest {
  @Test
  void preservesVersionOneFingerprint() {
    var codec = new JsonOperationCodec(new ObjectMapper());
    assertEquals(
        "66e480c0a348107d8860733ed8113dc71b056126f08b6050e1cbcba92302cda2",
        codec.hash("OPEN_ORDER", "{}", null));
  }
}
