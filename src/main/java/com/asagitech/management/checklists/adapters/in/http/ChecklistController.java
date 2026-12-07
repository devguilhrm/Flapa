package com.asagitech.management.checklists.adapters.in.http;

import com.asagitech.management.checklists.application.ChecklistPublication;
import com.asagitech.management.checklists.application.ChecklistService;
import io.swagger.v3.oas.annotations.Operation;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog")
public class ChecklistController {
  private final ChecklistService checklists;

  public ChecklistController(ChecklistService checklists) {
    this.checklists = checklists;
  }

  @PostMapping("/checklists")
  @Operation(
      summary = "Publicar checklist com grupos e itens",
      description = "Requer escopo catalog:write e autorização contextual quando aplicável.")
  public void checklist(
      @org.springframework.security.core.annotation.AuthenticationPrincipal
          org.springframework.security.oauth2.jwt.Jwt identity,
      @RequestBody ChecklistPublication.Checklist value) {
    checklists.publish(identity.getSubject(), value);
  }
}
