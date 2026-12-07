# Contrato HTTP

Base `/api/v1`. Todas as rotas de negócio exigem `Authorization: Bearer <token>` e permissões de frente quando aplicáveis. Instantes são ISO-8601 UTC e identificadores são UUID. POSTs retornam HTTP 200 nesta versão. Conflito de versão/chave retorna 409; regra inválida, 422; falta de acesso, 403; recurso ausente, 404. Erros de negócio têm `code` e `detail`. Falhas de autenticação/formato HTTP seguem também os códigos padrão 401/400 do Spring.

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
| GET `/catalog/work-fronts` | Frentes do usuário autenticado |
| GET `/catalog/equipment` | `workFrontId, limit=50, offset=0` |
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
| GET `/service-orders/revisions/{id}/content` | Perguntas, metadados de arquivos e classificações da revisão |
| POST `/service-orders/revisions/{id}/answers` | `expectedVersion, responses` |
| GET `/service-orders/revisions/{id}/pending` | Mapa de item para motivos impeditivos |
| POST `/service-orders/revisions/{id}/rectifications` | `id, reason`; origem é o ID no caminho |
| POST `/service-orders/revisions/{id}/seal` | `expectedVersion, findings` |
| POST `/service-orders/revisions/{id}/confirmations` | `hash, intention` |

Respostas têm `itemId, condition, observation`. Condições: `CONFORMING`, `NONCONFORMING`, `NOT_APPLICABLE`. O lote altera somente os itens enviados; não remove as demais respostas. Todos os itens são validados antes da gravação. A versão aumenta uma vez por lote, também quando o conteúdo não muda.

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

POST `/reports/revisions/{revisionId}` exige `orders:write`, revisão selada e confirmada; retorna `id, revisionId, template, hash`. GET `/reports/{id}/file` exige `orders:read` e a frente histórica; retorna PDF e `X-Content-SHA256`. Reemissão do mesmo template recupera os bytes persistidos.

## Não conformidades

| Método/caminho | Escopo e entrada |
|---|---|
| GET `/nonconformities/{id}` | `orders:read` |
| POST `/nonconformities/{id}/assign` | `maintenance:supervise`; `expectedVersion, responsibleId, deadline` |
| POST `/nonconformities/{id}/submit` | `maintenance:write`; `expectedVersion, description, startedAt` |
| POST `/nonconformities/{id}/review` | `maintenance:supervise`; `expectedVersion, cycleId, approved, observation` |

O responsável atribuído deve executar a submissão. O verificador deve ser outro usuário autorizado na frente. Reprovação encerra o ciclo corrente, preserva a decisão e permite nova submissão. A submissão retorna `cycleId`, que deve ser apresentado na decisão.

A projeção de NC desta versão usa nomes relacionais legíveis: `situacao, versao, responsavel_id, prazo_conclusao_em, aberta_em, concluida_em`; `cycleId` é adicional. Ela não deve ser confundida com a nomenclatura inglesa dos DTOs de comandos. Uma futura uniformização deve versionar o contrato. As NCs de uma ordem estão no seu `/history`.

## Agenda, painel e notificações

POST `/schedule`: `id, equipmentId, responsibleId, startsAt, endsAt`. POST `/schedule/{id}/cancel`: `expectedVersion, reason`. POST `/schedule/{id}/fulfill`: `expectedVersion, orderId`. GET `/schedule`: `workFrontId, from, to, limit, offset`. Escrita exige `orders:write`; leitura, `orders:read`. Atendimento requer ordem do mesmo equipamento/frente e revisão selada. Dois serviços no mesmo dia continuam distintos por seus UUIDs. Reservas do mesmo equipamento não podem se sobrepor.

GET `/indicators?workFrontId=<uuid>&from=<instant>&to=<instant>` exige `orders:read`. Janela `[from,to)` de até dez anos. Consulte [fórmulas](algorithms.md). Horas são decimais, proporções ficam entre 0 e 1 e denominador zero retorna `null`.

GET `/notifications?limit=50&offset=0` e POST `/notifications/{id}/read` usam `orders:read`. Destinatário e frente são verificados. Marcar lida novamente preserva o instante original. Notificação não é confirmação de push entregue.

## Sincronização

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

Comandos POST por ID: `/edit` recebe expectedVersion/modelId/fleetNumber, `/transfer` recebe expectedVersion/workFrontId, `/deactivate` recebe expectedVersion/reason. Transferência exige acesso nas duas frentes; versões antigas retornam VERSION_CONFLICT. Reenvio idêntico da última transição recupera o resultado sem duplicar histórico. Baixa preserva a lotação para autorização e impede novas ordens/reservas; dados históricos continuam preservados.

`POST /catalog/checklists` mantém o JSON existente. Mesmo modelId com versionId novo publica próximo número e arquiva a publicação anterior. Mesmo versionId e fingerprint recupera a publicação sem escrita; conteúdo diferente conflita. IDs de grupos/itens precisam ser novos em cada versão. A identidade usa manifesto com comprimentos explícitos. A categoria e o nome do modelo existente são preservados; código de item tem até 40 caracteres.
