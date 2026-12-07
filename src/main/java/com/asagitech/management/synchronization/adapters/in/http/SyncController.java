package com.asagitech.management.synchronization.adapters.in.http;

import com.asagitech.management.synchronization.api.SyncOperations;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.ObjectMapper;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/sync")
public class SyncController {
  public record Device(@NotNull UUID id, @NotBlank @Size(max = 160) String description) {}

  public record Operation(
      @NotNull UUID deviceId,
      @NotNull UUID operationId,
      UUID dependsOn,
      @NotBlank @Size(max = 80) String type,
      @NotNull Map<String, Object> payload) {}

  private final SyncOperations operations;
  private final ObjectMapper json;

  public SyncController(SyncOperations operations, ObjectMapper json) {
    this.operations = operations;
    this.json = json;
  }

  @PostMapping("/devices")
  public void register(@AuthenticationPrincipal Jwt identity, @Valid @RequestBody Device request) {
    operations.register(identity.getSubject(), request.id(), request.description());
  }

  @PostMapping("/operations")
  public SyncOperations.Receipt apply(
      @AuthenticationPrincipal Jwt identity, @Valid @RequestBody Operation request) {
    return operations.apply(
        identity.getSubject(),
        request.deviceId(),
        request.operationId(),
        request.dependsOn(),
        request.type(),
        json.writeValueAsString(canonical(request.payload())));
  }

  private Object canonical(Object value) {
    if (value instanceof Map<?, ?> map) {
      var sorted = new TreeMap<String, Object>();
      map.forEach((key, child) -> sorted.put(key.toString(), canonical(child)));
      return sorted;
    }
    if (value instanceof List<?> list) return list.stream().map(this::canonical).toList();
    return value;
  }
}
