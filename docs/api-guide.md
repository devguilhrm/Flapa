# Contrato HTTP

Base `/api/v1`. No perfil autenticado, rotas de negócio exigem `Authorization: Bearer <token>` e permissões de frente quando aplicáveis. No perfil `mvp-no-auth`, usam o ator declaratório `X-Actor-Id` do diretório operacional, conforme ADR 005; esse modo não comprova identidade. Instantes são ISO-8601 UTC e identificadores são UUID. POSTs retornam HTTP 200 nesta versão. Conflito de versão/chave retorna 409; regra inválida, 422; falta de acesso, 403; recurso ausente, 404. Autenticação ausente/inválida retorna 401; formato HTTP/JSON inválido, 400. Todos esses erros usam `code`, `detail` e `fieldErrors` (array vazio quando inaplicável). Cada erro de campo possui `field` e `message`, sem o valor enviado. O perfil `base` mantém o bloqueio de negócio com 403.

Exemplo de validação de corpo (422):

```json
{"code":"INVALID_REQUEST","detail":"Verifique os dados enviados.","fieldErrors":[{"field":"equipmentId","message":"não deve ser nulo"}]}
```

Consulte o OpenAPI para os DTOs explícitos de NC, indicadores, checklist, notificações, frentes/usuários, frota e histórico/conteúdo da ordem. Nomes JSON v1 foram preservados, inclusive os campos relacionais portugueses já publicados. Mapas SQL internos não representam esquemas HTTP abertos.

As rotas `/catalog` são uma convenção HTTP compatível: sua implementação pertence a access, fleet, checklists ou nonconformities conforme a operação. Não existe um proprietário de negócio global catalog. Cadastros operacionais de Frota, Checklists e classificações revalidam usuário ativo. O provisionamento inicial de identidade/frente conserva o contrato administrativo de bootstrap por JWT/catalog:write descrito em [context-map](context-map.md).

Escopos: `orders:read`, `orders:write`, `catalog:write`, `maintenance:write`, `maintenance:supervise`. A escrita não implica automaticamente o escopo de leitura: emita ambos para o técnico. O backend lê os scopes como authorities `SCOPE_<scope>`.

## Documentação interativa

Swagger UI em `/swagger-ui.html`; especificação gerada em `/v3/api-docs` (JSON) e `/v3/api-docs.yaml` (YAML). Resumos, escopos e esquema Bearer são descritos na interface. Consulte [Swagger](swagger-guide.md). Essas rotas de documentação são públicas; as regras dos endpoints abaixo permanecem obrigatórias.

## Cadastros

| Método/caminho | Corpo ou filtros |
|---|---|
| POST `/catalog/users` | `id, subject, name` |
| POST `/catalog/work-fronts` | `id, code, name` |
| POST `/catalog/users/{id}/work-fronts/{frontId}` | Associa usuário e frente |
| POST `/catalog/manufacturers`, `/categories`, `/components`, `/defect-types` | `id, name` |
| POST `/catalog/models` | `id, manufacturerId, categoryId, name` |
| POST `/catalog/equipment` | `id, modelId, workFrontId, fleetNumber` |
| POST `/catalog/checklists` | `modelId, versionId, categoryId, name, groups` |
| GET `/catalog/checklists` | Catálogo corporativo publicado; `categoryId, q, limit=50, offset=0`; headers de paginação |
| GET `/catalog/checklists/{versionId}` | Definição publicada/arquivada preservada, grupos/regras e autoria/data quando conhecidas |
| GET `/catalog/checklist-drafts` | Rascunhos privados do autor; `limit=50, offset=0`; continuar até página menor que limit |
| GET `/catalog/checklist-drafts/{id}` | `id, version, definition, updatedAt`; outro autor recebe 404 |
| POST `/catalog/checklist-drafts/{id}` | `expectedVersion, definition`; zero cria, versão desatualizada/carga diferente conflita |
| GET `/catalog/work-fronts` | Frentes do usuário autenticado |
| GET `/catalog/equipment` | `workFrontId`, `includeInactive`, `active`, `q`, `manufacturerId`, `categoryId`, `modelId`, `fleetNumber`, `assetNumber`, `licensePlate`, `plateEnding`, `limit=50`, `offset=0` |
| GET `/catalog/equipment/{id}/checklists` | Versões publicadas compatíveis |
| GET `/catalog/equipment/{id}/checklists/{version}` | Metadados e perguntas |
| GET `/catalog/components`, `/catalog/defect-types` | Classificações disponíveis |
| GET `/catalog/users` | `workFrontId`; possíveis responsáveis ativos |

POSTs de catálogo exigem `catalog:write`; GETs, `orders:read`. Um grupo possui `id, title, items`. Um item possui `id, code, description, required, allowsNotApplicable, observationRequired, evidenceRequired`. Sua posição no array define a ordem. Publicar tudo é uma transação. IDs de itens, grupos e versão precisam ser novos. Publicação vazia ou com código repetido na versão é rejeitada.

## Ordem e revisão

| Método/caminho | Entrada/comportamento |
|---|---|
| POST `/service-orders` | `id, equipmentId`; criação idempotente para mesmo ator/equipamento |
| GET `/service-orders` | `workFrontId, limit=50, offset=0`; máximo 100 |
| GET `/service-orders/{id}` | Estado, frente histórica e versão da ordem |
| GET `/service-orders/{id}/history` | Revisões, auditoria da ordem e NCs originadas |
| POST `/service-orders/{id}/cancel` | `expectedVersion, reason` |
| POST `/service-orders/{orderId}/revisions` | `id, checklistVersionId`; primeira revisão |
| GET `/service-orders/revisions/{id}` | Versão, respostas, estado e hash |
| GET `/service-orders/revisions/{id}/content` | Metadados do checklist (`checklist.id/number/name`), perguntas, arquivos e classificações da revisão; inclui versões arquivadas preservadas |
| POST `/service-orders/revisions/{id}/answers` | `expectedVersion, responses` |
| GET `/service-orders/revisions/{id}/pending` | Mapa de item para motivos impeditivos |
| POST `/service-orders/revisions/{id}/rectifications` | `id, reason`; origem é o ID no caminho |
| POST `/service-orders/revisions/{id}/seal` | `expectedVersion, findings` |
| POST `/service-orders/revisions/{id}/confirmations` | `hash, intention` |

Respostas têm `itemId, condition, observation`. Condições: `CONFORMING`, `NONCONFORMING`, `NOT_APPLICABLE`. O lote altera somente os itens enviados; não remove as demais respostas. Todos os itens são validados antes da gravação. A versão aumenta uma vez por lote, também quando o conteúdo não muda.

GET `/service-orders` também aceita `equipmentId`, `status=OPEN|CANCELLED`, `from` inclusivo e `to` exclusivo sobre a abertura (`aberta_em`). Datas são opcionais e independentes; intervalo vazio/invertido retorna 422. A frente histórica é obrigatória. Filtros precedem a paginação e a ordenação é por abertura/ID. O corpo continua sendo array; headers `X-Total-Count`, `X-Limit`, `X-Offset`, `X-Has-Next` informam paginação no mesmo snapshot PostgreSQL. Frontend em outra origem precisa expor esses headers na configuração CORS/proxy.

```json
{
  "expectedVersion": 1,
  "responses": [
    {"itemId": "<uuid-do-item>", "condition": "NONCONFORMING", "observation": "Vazamento observado"}
  ]
}
```

Cada classificação em `findings` contém `id, itemId, componentId, defectTypeId, severity, description`. Criticidades: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`. Toda resposta NC exige ao menos uma classificação. Esse `id` será a identidade da NC. Na retificação, repetir a NC exige os mesmos item, componente, tipo, criticidade e descrição; um ID alheio é rejeitado. Alterar conteúdo selado exige nova revisão, sem sobrescrever o PDF anterior.

## Imagens e relatório

Upload multipart: POST `/service-orders/revisions/{revisionId}/items/{itemId}/evidence`, campos `id` (UUID da evidência), `expectedVersion` e `file`. O item deve ter resposta. Aceita PNG/JPEG verificáveis, até 10 MB e 25 megapixels. Repetir ID, item, revisão e bytes recupera o resultado sem acrescentar arquivo. Reutilizar o ID em outro item gera conflito.

GET `/service-orders/evidence/{id}` baixa os bytes mediante nova autorização. Guarde hash e identificador do servidor, não um caminho de banco.

POST `/service-orders/revisions/{revisionId}/evidence/{id}/remove` recebe `{expectedVersion,reason}` e retorna `{revisionId,version}`. Exige rascunho, versão corrente e motivo; incrementa versão e preserva ator/histórico/bytes. Reenvio pelo mesmo ator/base/motivo recupera o recibo original, inclusive após selagem; comando diferente conflita. Content retorna evidências ativas e `removedEvidence` separadamente. Download retirado retorna 404. Para substituir, envie nova foto com UUID novo; o UUID retirado não pode ser reutilizado. Não há retirada em revisão selada.

POST `/reports/revisions/{revisionId}` exige `orders:write`, revisão selada e confirmada; retorna `id, revisionId, template, hash`. GET `/reports/{id}/file` exige `orders:read` e a frente histórica; retorna PDF e `X-Content-SHA256`. Reemissão do mesmo template recupera os bytes persistidos.

## Não conformidades

| Método/caminho | Escopo e entrada |
|---|---|
| GET `/nonconformities` | `orders:read`; `workFrontId` obrigatório, `responsibleId`, `status`, busca literal `q`, `equipmentId`, `severity`, `from`/`to` opcionais, `limit=50` (1–100), `offset=0` (>=0) |
| GET `/nonconformities/{id}` | `orders:read` |
| POST `/nonconformities/{id}/assign` | `maintenance:supervise`; `expectedVersion, responsibleId, deadline` |
| POST `/nonconformities/{id}/submit` | `maintenance:write`; `expectedVersion, description, startedAt, absenceReason?` ou multipart com evidenceId/file |
| GET `/nonconformities/{id}/evidence/{evidenceId}` | `orders:read`; download PNG/JPEG do ciclo, autorizado pela frente histórica da NC |
| GET `/nonconformities/{id}/reinspection-candidates` | `orders:read` e gestor; `limit=100`, `offset=0`; somente revisões qualificadas e autorizadas |
| POST `/nonconformities/{id}/reinspections` | `maintenance:supervise` e gestor; `expectedVersion, revisionId`; vínculo idempotente, sem resolução automática |
| GET `/catalog/equipment/{id}/release` | `orders:read`; estado efetivo e histórico paginado, com autorização por frente |
| POST `/service-orders/revisions/{id}/release-decisions` | `maintenance:supervise` e gestor; `id, expectedEquipmentVersion, released, reason`; fundamento selado corrente |
| GET `/service-orders/occurrences` | `orders:read`; frente, busca, situação, equipamento, criticidade, período e paginação; identidade resposta/revisão distinta da NC |
| POST `/nonconformities/{id}/review` | `maintenance:supervise`; `expectedVersion, cycleId, approved, observation` |

O responsável atribuído deve executar a submissão. O verificador deve ser outro usuário autorizado na frente. Reprovação encerra o ciclo corrente, preserva a decisão e permite nova submissão. A submissão retorna `cycleId`, que deve ser apresentado na decisão.

Detalhe e listagem também retornam `cycleId` do ciclo aberto, permitindo recuperar a tela em outra sessão ou por outro verificador. Sem ciclo aberto (inclusive após decisão), o campo é `null`. A listagem retorna array, ordenado por `aberta_em,id`, com autorização pela frente histórica e filtros aplicados antes da paginação. Situações aceitas: `OPEN`, `ASSIGNED`, `IN_PROGRESS`, `AWAITING_REVIEW`, `COMPLETED`, `CANCELLED`. Paginação/situação inválida retorna 422. Consultar outra frente retorna 403.

A projeção de NC desta versão usa nomes relacionais legíveis: `situacao, versao, responsavel_id, prazo_conclusao_em, aberta_em, concluida_em`; `cycleId` é adicional. Ela não deve ser confundida com a nomenclatura inglesa dos DTOs de comandos. Uma futura uniformização deve versionar o contrato. As NCs de uma ordem estão no seu `/history`.

## Agenda, painel e notificações

POST `/schedule`: `id, equipmentId, responsibleId, startsAt, endsAt`, com `checklistVersionId/operator/nonconformityId` opcionais. POST `/schedule/{id}/cancel`: `expectedVersion, reason`. POST `/schedule/{id}/fulfill`: `expectedVersion, orderId`. GET `/schedule`: `workFrontId, from, to, responsibleId, limit, offset`. Escrita exige `orders:write`; leitura, `orders:read` no perfil JWT. Atendimento exige OS COMPLETED do mesmo equipamento/frente/responsável, checklist compatível quando fixado, revisão corrente selada/confirmada pelo executor e PDF emitido. Ausência do PDF retorna 409 SCHEDULE_REPORT_REQUIRED. O resultado preserva context.reportId, inclusive após retificação. Mesma versão-base/OS recupera atendimento; histórico/outbox não duplicam. Dois serviços no mesmo dia continuam distintos por seus UUIDs. Equipamento e responsável não podem ter sobreposição; intervalos são [início,fim).

GET `/indicators?workFrontId=<uuid>&from=<instant>&to=<instant>` exige `orders:read` no perfil JWT e gestor no perfil MVP. Janela `[from,to)` de até dez anos. A fórmula `flapa-v2` conta conclusão central explícita e execução IN_PROGRESS; primeira selagem sozinha não comprova conclusão. Atendimento usa o fato FULFILLED e produtividade usa o responsável da conclusão. Consulte [fórmulas](algorithms.md). Horas são decimais, proporções ficam entre 0 e 1 e denominador zero retorna `null`.

GET `/notifications?limit=50&offset=0` e POST `/notifications/{id}/read` usam `orders:read`. Destinatário e frente são verificados. Marcar lida novamente preserva o instante original. Notificação não é confirmação de push entregue.

A caixa também aceita `workFrontId`, `unread=true|false`, `type`, `severity` e `from`/`to` (instantes UTC em `[from,to)`). Filtros e autorização precedem paginação; headers `X-Total-Count`, `X-Unread-Count`, `X-Limit`, `X-Offset`, `X-Has-Next` preservam o recorte central. O corpo continua array. Cada aviso inclui origem `orderId` ou `scheduleId`, frente histórica, NC/revisão quando existentes, criticidade, metadados do agregado e instantes de ocorrência, recebimento e leitura. Ausência de instante histórico não é preenchida pela hora atual.

GET/POST `/notifications/preferences` são privados por ator. POST recebe `expectedVersion`, `systemNotices`, `inspectionSummary`; retorna versão produzida e opções. Replay idêntico na versão imediatamente produzida recupera o resultado; divergência conflita. Ausência de registro retorna versão zero e padrões. Desligar avisos suspende o contador automático do cabeçalho, preservando caixa e histórico. Tema/autosalvamento são locais por contexto. Falha local após sucesso central é informada separadamente.

GET `/notifications/summary?workFrontId=<uuid>` aplica a preferência de resumo e retorna `enabled`, `asOf`, `openOrders`, `inProgressOrders`, `completedOrders`, `ordersWithNonconformities`. Desligado retorna contagens nulas; ligado consulta fatos centrais autorizados por frente e propriedade. A caixa aberta atualiza lista/resumo a cada 20 segundos sem sobrepor consultas do mesmo recorte. Matriz de eventos e lacunas em [e7-events.md](../specs/005-mvp-full-integration/e7-events.md).

## Radar de métricas

O radar usa o contrato aceito no [ADR 003](adr/003-radar-frontend-formulas.md), separado da projeção legada `/indicators`.

- POST `/indicators/radar/records` exige `maintenance:supervise` e acesso ao equipamento ativo. Corpo: `id, equipmentId, period` (`YYYY-MM`), `operatingHours, repairHours, resolvedFailures, sourceReference, causes` (array de `name, quantity`). Horas não negativas e finitas; falhas inteiras; soma das causas igual ao total. Fonte é a referência de um boletim/conferência operacional, não um identificador de exemplo local. Uma amostra imutável por equipamento/mês. Mesmo UUID/conteúdo recupera o registro; conteúdo diferente ou mês já ocupado retorna 409. Os fatos são declarados pelo supervisor, não inferidos de NCs.
- GET `/indicators/radar` exige `orders:read`, `workFrontId`, `from`, `to` mensais em `[from,to)` (máximo 120 meses), `equipmentId` opcional e `horizonHours` (padrão 24). Retorna `formulaVersion`, `basis=DECLARED_MONTHLY_TOTALS`, `status`, `calculatedAt`, `sampleSize`, `sourceIds`, `equipamentos`, `total`, `serie`, `paretoCauses`, `paretoEquipment` e `reliability`.
- `total` e cada mês da série expõem `horasOperacao`, `horasReparo`, `falhasResolvidas`, `mtbf`, `mttr`, `disponibilidade`. Série inclui meses sem dados, com razões null. Pareto retorna `nome`, `quantidade`, `acumulado` (percentual inteiro). Disponibilidade é percentual 0–100; reliability é proporção 0–1 e assume taxa constante.
- GET `/indicators/radar/records/{id}` recupera a fonte e os valores usados, revalidando a frente histórica. `sourceIds` permite detalhar a população. Sem amostras, `status=UNAVAILABLE`; com amostras e zero falhas, médias e R(t) permanecem null.

Pareto de equipamento agrega por UUID estável e também devolve `equipmentId`; mudanças no número de frota não dividem a contagem. O rótulo usa o snapshot mais recente da população consultada.

Não há correção destrutiva de amostras mensais: futuras retificações precisam preservar substituição/histórico. O frontend Saga-senai ainda precisa trocar as fontes de exemplo por chamadas a esse contrato; seus arquivos não foram alterados nesta entrega.

## Protocolo de sincronização

POST `/sync/devices`: `id, description`. POST `/sync/operations`: `deviceId, operationId, dependsOn, type, payload`. Exigem `orders:write`; o dispositivo pertence ao usuário autenticado. `dependsOn` é opcional e referencia operação aplicada do mesmo dispositivo.

```json
{
  "deviceId": "<uuid-do-dispositivo>",
  "operationId": "<uuid-da-operacao>",
  "type": "OPEN_ORDER",
  "payload": {"id": "<uuid-da-ordem>", "equipmentId": "<uuid-do-equipamento>"}
}
```

| Tipo | Payload |
|---|---|
| `OPEN_ORDER` | `id, equipmentId` |
| `CANCEL_ORDER` | `id, expectedVersion, reason` |
| `CREATE_REVISION` | `id, orderId, checklistVersionId` |
| `SAVE_ANSWERS` | `id, expectedVersion, responses` |
| `RECTIFY_REVISION` | `id` da nova revisão, `sourceId, reason` |
| `SEAL_REVISION` | `id, expectedVersion, findings` |
| `CONFIRM_REVISION` | `id, hash, intention` |

Recibo contém `operationId, state, result`. `state` é `APPLIED`, `CONFLICT` ou `REJECTED`; `result` é uma **string JSON** persistida, a ser decodificada pelo cliente. HTTP 200 de sync não significa operação aplicada: avalie `state`. Falta de permissão, dependência pendente e falha técnica não geram ACK terminal. Não reutilize uma chave para corrigir um payload: gere outra operação após resolver o conflito.

Não há endpoint que forneça credenciais de banco, login local ou delta incremental. A preparação e reconciliação do cliente estão no [guia offline](offline-guide.md).
## Reenvio dos comandos de conclusão e agenda

Selagem aceita replay do mesmo autor, versão-base e conjunto completo de classificações, retornando a revisão preservada sem novo evento. Cancelamento de reserva aceita replay do mesmo motivo normalizado e versão-base. A autorização é revalidada. Conteúdo diferente continua em conflito. A publicação de checklist rejeita estrutura/código duplicado antes da escrita com `422 INVALID_REQUEST`.

## Frota e publicação versionada

`POST /catalog/equipment` mantém o corpo existente e agora passa pelo EquipmentService com autorização na frente inicial. `GET /catalog/equipment/{id}` retorna identidade, modelo, frente, frota normalizada, ativo e versão. `GET /catalog/equipment/references/{kind}` fornece manufacturers/categories/models com limit/offset. `GET /catalog/equipment/{id}/allocations` lista lotações autorizadas; `/history` retorna alterações auditadas. GET exige orders:read, comandos exigem catalog:write e usuário ativo.

`POST /catalog/equipment/{id}/operational-state` recebe `expectedVersion`, `reason` e um eixo por comando: `availability` (`AVAILABLE`, `MAINTENANCE`) ou `operation` (`STOPPED`, `OPERATING`). A lista e o detalhe expõem os dois campos, com NULL enquanto não informados. O histórico preserva o valor declarado e a versão. O comando exige gestor no perfil MVP ou o escopo de escrita de catálogo no perfil autenticado.

Comandos POST por ID: `/edit` recebe expectedVersion/modelId/fleetNumber, `/transfer` recebe expectedVersion/workFrontId/reason, `/deactivate` recebe expectedVersion/reason. Transferência exige acesso nas duas frentes; versões antigas retornam VERSION_CONFLICT. Reenvio idêntico da última transição recupera o resultado sem duplicar histórico. Baixa preserva a lotação para autorização e impede novas ordens/reservas; dados históricos continuam preservados.

`POST /catalog/checklists` mantém o JSON existente. Mesmo modelId com versionId novo publica próximo número e arquiva a publicação anterior. Mesmo versionId e fingerprint recupera a publicação sem escrita; conteúdo diferente conflita. IDs de grupos/itens precisam ser novos em cada versão. A identidade usa manifesto com comprimentos explícitos. A categoria e o nome do modelo existente são preservados; código de item tem até 40 caracteres.

## Preparação e leituras da revisão

POST `/service-orders/revisions/{id}/preparation` recebe `id`, `expectedVersion`, `location`, `operator`, `notes`, `hourMeter`, `odometer` e `observedAt`. Campos textuais opcionais são normalizados para vazio; local/operador admitem 200 caracteres e observação 4000. Horas e quilômetros são opcionais; com medição, instante declarado é obrigatório. Use strings decimais no web para preservar exatidão: `"100.25"` horas e `"9007199254740993"` km. A API também aceita números JSON dentro da precisão definida.

O recibo `{revisionId,preparationId,version}` conserva a versão original após replay idêntico, inclusive depois de selar. Mesmo ID com outro ator/revisão/conteúdo conflita. GET `/content` traz `preparation` com identidade, ator, baseVersion, receivedAt e details (location/operator/notes/hourMeter/odometer/observedAt); os decimais de leitura são strings ou null. Revisão sem preparação retorna null, sem leituras fabricadas.

A gravação exige rascunho e versão corrente, incrementa revisão e auditoria na transação e preserva versões anteriores. Regressão frente a eventos anteriores/posteriores retorna `422 MEASUREMENT_REGRESSION`; formato/precisão inválidos retornam `422 INVALID_REQUEST`, com erros de campo quando detectados na borda. Não se usa chegada da rede como horário de leitura. Aplicabilidade obrigatória por modelo e reset formal continuam pendentes; não inferir regras pelo nome da máquina. Consulte ADR 006.

### Tratamento e liberação na E6

O detalhe da NC expõe ciclos/ações/evidências/decisões, sourceRevisionId para origem exata, revisão corrente para fundamento e reinspeções vinculadas. Foto ou justificativa são obrigatórias em novas submissões altas/críticas; o material é congelado por ciclo. Verificador difere de todos os executores e decide somente o ciclo corrente. Outra inspeção conforme não resolve uma NC sem o tratamento explícito.

Concluir uma inspeção ou aprovar uma correção não libera equipamento. NC alta/crítica ativa impede liberação; novo impedimento, fundamento superado ou baixa posterior invalidam o reaproveitamento da decisão anterior. Decisão humana guarda motivo/ator/frente/versão/snapshot e suporta replay por UUID/carga. O cliente conserva o comando antes de enviar e recupera confirmação após recarga. Detalhes e exemplos estão em specs/005-mvp-full-integration/contracts.md e e6-acceptance.md.
