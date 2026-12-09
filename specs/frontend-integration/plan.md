# Contratos para integração frontend

Preservar o JSON v1 e suas URLs. DTOs de saída ficam nos adaptadores HTTP dos proprietários; mapas internos de consultas permanecem projeções SQL, sem dependência de Jackson no núcleo. A conversão usa o ObjectMapper configurado pela aplicação e é verificada pelos testes HTTP existentes.

NC: consulta por frente histórica autorizada, com filtros antes de paginação e ciclo aberto recuperável por ID. Não criar tabela ou migration: os fatos e o índice único de ciclo aberto já existem.

Erros: um DTO compartilhado de transporte, usado pelo advice MVC e pelos handlers de segurança. Preservar códigos/status de negócio e o bloqueio 403 do perfil base. Validar 401/403, JSON e parâmetros inválidos, campos obrigatórios e documentação OpenAPI.
