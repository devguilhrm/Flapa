package com.asagitech.management.access.adapters.in.http;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.*;

public final class AccessResponses {
  private AccessResponses() {}

  @Schema(name = "AccessWorkFront")
  public record WorkFront(UUID id, String code, String name) {}

  @Schema(name = "AccessUser")
  public record User(UUID id, String name) {}
}
