package com.asagitech.management.notifications.adapters.in.http;

import com.asagitech.management.notifications.application.*;
import com.asagitech.management.platform.api.HttpActor;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@RestController @Profile("!base") @RequestMapping("/api/v1/notifications/preferences")
public class NotificationPreferenceController {
  public record Change(@Min(0) long expectedVersion,@NotNull Boolean systemNotices,@NotNull Boolean inspectionSummary) {}
  private final NotificationPreferences preferences;
  public NotificationPreferenceController(NotificationPreferences preferences) {this.preferences=preferences;}
  @GetMapping @Operation(summary="Consultar preferências privadas de avisos e resumo interno")
  public NotificationSettings get(@Parameter(hidden=true) HttpActor actor) {return preferences.get(actor.subject());}
  @PostMapping @Operation(summary="Salvar preferências com versão e recuperação do resultado por reenvio")
  public NotificationSettings save(@Parameter(hidden=true) HttpActor actor,@Valid @RequestBody Change change) {
    return preferences.save(actor.subject(),change.expectedVersion(),change.systemNotices(),change.inspectionSummary());
  }
}
