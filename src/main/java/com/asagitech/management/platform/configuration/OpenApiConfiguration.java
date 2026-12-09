package com.asagitech.management.platform.configuration;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.*;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import java.util.List;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfiguration {
  @Bean
  OpenApiCustomizer errorDocumentation() {
    return specification -> {
      io.swagger.v3.core.converter.ModelConverters.getInstance()
          .readAll(com.asagitech.management.platform.http.ApiError.class)
          .forEach((name, schema) -> specification.getComponents().addSchemas(name, schema));
      specification
          .getPaths()
          .forEach(
              (path, item) ->
                  item.readOperations()
                      .forEach(
                          operation -> {
                            for (String status :
                                List.of(
                                    "400", "401", "403", "404", "405", "409", "413", "415", "422",
                                    "500")) {
                              if (path.equals("/api/v1/health")
                                  && (status.equals("401") || status.equals("403"))) continue;
                              operation
                                  .getResponses()
                                  .addApiResponse(
                                      status,
                                      new ApiResponse()
                                          .description(
                                              "Erro; code identifica a causa e fieldErrors detalha"
                                                  + " campos inválidos quando aplicável.")
                                          .content(
                                              new Content()
                                                  .addMediaType(
                                                      "application/json",
                                                      new MediaType()
                                                          .schema(
                                                              new Schema<>()
                                                                  .$ref(
                                                                      "#/components/schemas/ApiError")))));
                            }
                          }));
    };
  }

  @Bean
  OpenAPI flapaOpenApi() {
    return new OpenAPI()
        .info(
            new Info()
                .title("Flapa API")
                .version("v1")
                .description(
                    """
                    API de ordens de serviço, checklists, evidências e correção verificada.

                    Em Authorize, informe somente o token JWT emitido pelo provedor OIDC.
                    O Swagger acrescenta o prefixo Bearer. Usuário ativo e acesso à frente
                    continuam obrigatórios em cada operação de negócio.

                    Escopos: orders:read, orders:write, catalog:write,
                    maintenance:write e maintenance:supervise. Escrita não implica leitura.
                    Consulte docs/api-guide.md para os escopos de cada operação.

                    POSTs bem-sucedidos retornam 200. Conflitos de versão/chave retornam 409;
                    dados inválidos retornam 422. Operações sync podem retornar HTTP 200
                    com state CONFLICT ou REJECTED: examine sempre o recibo.
                    """))
        .components(
            new Components()
                .addSecuritySchemes(
                    "bearerAuth",
                    new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")))
        .addSecurityItem(new SecurityRequirement().addList("bearerAuth"));
  }

  @Bean
  OpenApiCustomizer publicHealthDocumentation() {
    return specification -> {
      var health = specification.getPaths().get("/api/v1/health");
      if (health != null && health.getGet() != null) health.getGet().setSecurity(List.of());
    };
  }
}
