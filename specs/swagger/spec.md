# Documentação interativa do contrato HTTP

Disponibilizar Swagger UI e OpenAPI para os controllers ativos, preservando autorização e independência do núcleo.

## Aceites

- GET público de `/swagger-ui.html`, recursos da UI, JSON e YAML da especificação.
- Metadados Flapa API v1, autenticação Bearer JWT e health sem exigência de token.
- Resumos em português e escopos descritos nas operações de negócio.
- Campos de comando derivados dos DTOs; upload multipart e downloads binários identificados.
- Nenhuma rota de negócio liberada em consequência do acesso público à documentação.
- Perfil base descreve somente health; configuração permite desativar a documentação.
- Testes HTTP de página/recursos/configuração e integração que compara o contrato com os controllers registrados.

## Plano aplicado

springdoc-openapi-starter-webmvc-ui 3.2.1 compatível com Spring Boot 4.2. Configuração em platform, anotações nos adaptadores HTTP e nenhuma dependência do domínio/aplicação em Swagger. Especificação gerada em runtime; exportação em target apenas como evidência de teste.

## Evidência TDD

Dois testes iniciais falharam por bloqueio 403 das rotas de documentação antes da implementação. A validação completa e os resultados estão em docs/validation.md. Projeções Map continuam com esquema genérico e são explicadas no guia da API.
