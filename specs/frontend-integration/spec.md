# Consultas e erros para frontend

Complementa os aceites em [service-orders](../service-orders/spec.md).

- Outro verificador recupera `cycleId` via GET da NC após submissão; após decisão, o campo é null. Ciclo antigo continua rejeitado.
- GET `/api/v1/nonconformities` exige `workFrontId`; aceita `responsibleId`, `status`, `limit` (padrão 50, máximo 100) e `offset` (padrão 0). Retorna array em ordem `aberta_em,id`, sem misturar frentes ou multiplicar NCs por ciclos.
- DTOs HTTP explícitos descrevem consultas de NC, indicadores, checklist, notificações, acesso, frota e conteúdo/histórico da ordem, preservando os nomes existentes.
- Erros possuem `code`, `detail` e `fieldErrors` (array, vazio quando inaplicável). Cada erro de campo tem `field` e `message`; valores enviados não são incluídos.
- JWT ausente/inválido retorna 401; escopo insuficiente retorna 403. O perfil base continua bloqueando negócio com 403.
- Corpo validável inválido retorna 422; formato HTTP/JSON inválido retorna 400. Conflitos preservam 409.

## Consultas de ordens

- Na lista de inspeções, arrastar horizontalmente a área dos registros percorre a situação anterior/próxima (Todas, Em andamento, Aguardando validação, Concluídas, Canceladas), sem trocar a seção da página ou ultrapassar os limites. Usa o mesmo limiar de 60 px do checklist, captura após reconhecer a direção horizontal e preserva rolagem vertical, campos e botões. Gesto cancelado não troca o filtro; ações dos cards continuam disponíveis pelo botão Mostrar ações.
- A barra de situação se estende igualmente 12 px para cada lado, preservando o texto das opções e margens internas simétricas.

GET /service-orders preserva array v1 e aceita equipmentId, status (OPEN/CANCELLED), from inclusivo e to exclusivo sobre aberta_em. Frente historica obrigatoria e filtros precedem paginacao. Headers X-Total-Count, X-Limit, X-Offset e X-Has-Next descrevem a mesma populacao em snapshot consistente. Limites de data podem ser informados separadamente; intervalo invertido/vazio retorna 422.
