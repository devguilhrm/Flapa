package com.asagitech.management.access.adapters.in.http;

import com.asagitech.management.access.application.OperationalDirectory;
import java.util.List;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;

@RestController
@Profile("mvp-no-auth & !base")
@RequestMapping("/api/v1/mvp")
public class MvpDirectoryController {
  public record Directory(List<OperationalDirectory.User> users) {}
  private final OperationalDirectory directory;
  public MvpDirectoryController(OperationalDirectory directory) { this.directory = directory; }
  @GetMapping("/directory")
  @SecurityRequirements
  @Operation(summary = "Consultar usuários e frentes para seleção declaratória no MVP")
  public Directory directory() { return new Directory(directory.users()); }
}
