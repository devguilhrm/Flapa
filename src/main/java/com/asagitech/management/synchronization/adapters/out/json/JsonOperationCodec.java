package com.asagitech.management.synchronization.adapters.out.json;

import com.asagitech.management.synchronization.application.OperationCodec;
import java.security.*;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

/** Mantém exatamente os bytes usados pelo hash dos recibos anteriores. */
@Component
@Profile("!base")
public class JsonOperationCodec implements OperationCodec {
  private final ObjectMapper json;

  public JsonOperationCodec(ObjectMapper json) {
    this.json = json;
  }

  @Override
  public String hash(String type, String payload, UUID dependency) {
    try {
      return HexFormat.of()
          .formatHex(
              MessageDigest.getInstance("SHA-256")
                  .digest(
                      json.writeValueAsBytes(
                          List.of(
                              type, payload, dependency == null ? "" : dependency.toString()))));
    } catch (NoSuchAlgorithmException error) {
      throw new IllegalStateException(error);
    }
  }

  @Override
  public String failure(String code, String detail) {
    return json.writeValueAsString(Map.of("code", code, "detail", detail));
  }
}
