# Trabalho verificável

- [x] Registrar contratos e aceites.
- [x] Reproduzir ausência de cycleId e erro de autenticação sem code em testes HTTP/PostgreSQL.
- [x] Implementar filtros autorizados e paginação de NC no PostgreSQL.
- [x] Devolver ciclo aberto no detalhe e listagem.
- [x] Introduzir DTOs HTTP de consultas, preservando JSON v1.
- [x] Unificar advice MVC e erros de segurança.
- [x] Verificar suíte completa e contratos OpenAPI.
- [x] Atualizar documentação e registrar resultados observados.

Em 9 de dezembro de 2026: `mvnw.cmd -o verify`, Java 25, BUILD SUCCESS e código de saída 0. Surefire: 50 testes; Failsafe: 24 testes; zero falhas, erros ou ignorados. PostgreSQL temporário e Kafka embarcado participaram. A fase vermelha anterior reproduziu ausência de `cycleId` e de `code` no 401; teste adicional reproduziu ausência do 401 no OpenAPI. Nenhum teste de navegador ou emissor OIDC externo foi realizado.
