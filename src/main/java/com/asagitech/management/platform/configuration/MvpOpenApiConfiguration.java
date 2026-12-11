package com.asagitech.management.platform.configuration;

import io.swagger.v3.oas.models.parameters.Parameter;
import io.swagger.v3.oas.models.media.StringSchema;
import java.util.List;
import java.util.Map;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.*;

@Configuration
@Profile("mvp-no-auth & !base")
public class MvpOpenApiConfiguration {
  @Bean
  OpenApiCustomizer declaredActorDocumentation() {
    return specification -> {
      specification.setSecurity(List.of());
      specification.getComponents().setSecuritySchemes(Map.of());
      specification.getInfo().setDescription(
          "Ambiente MVP sem autenticação. Selecione o usuário em /api/v1/mvp/directory "
              + "e envie seu UUID em X-Actor-Id. A identidade é declaratória.");
      specification.getPaths().forEach((path, item) -> {
        if (!path.startsWith("/api/v1/") || path.equals("/api/v1/health")
            || path.equals("/api/v1/mvp/directory")) return;
        item.readOperations().forEach(operation -> {
          operation.setSecurity(List.of());
          operation.addParametersItem(new Parameter().name("X-Actor-Id").in("header")
              .required(true).description("UUID do usuário ativo declarado para a operação.")
              .schema(new StringSchema().format("uuid")));
          if (operation.getDescription() != null)
            operation.setDescription("Perfil MVP: ator declarado em X-Actor-Id. As regras de integridade e frente continuam aplicáveis.");
        });
      });
    };
  }
}
