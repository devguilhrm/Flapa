# Matriz de integração e contratos

Prefixo comum `/api/v1`. Rotas nesta seção “Existente” foram localizadas no código; extensões são trabalho proposto, não endpoints disponíveis. Não reutilizar `specs/frontend-integration` como se já entregasse integração web: aquela feature melhorou contratos do backend.

| Consumidor | Existente no Spring | Adaptação/extensionamento necessário |
| --- | --- | --- |
| Seleção operacional | `GET catalog/users`, `GET catalog/work-fronts`, POST de cadastro/vínculo | Bootstrap mínimo e diretório inicial sem Bearer no perfil MVP; usuário com perfil operacional e frentes; `X-Actor-Id` após escolha. |
| Equipamentos | `GET/POST catalog/equipment`, detalhe, `references/{kind}`, history, allocations; POST edit/transfer/deactivate/reactivate/operational-state | Filtros por UUID, situação e identificação, ordenação por frota/ID e metadados de paginação. Disponibilidade e operação são estados independentes e anuláveis. A consulta de QR usa o catálogo autorizado da frente. Liberação usa o contrato da E6 descrito abaixo. |
| Checklist | POST `catalog/checklists`; GET `catalog/checklists` e `/{versionId}`; GET/POST `catalog/checklist-drafts/{id}` e lista de rascunhos; consultas por equipamento existentes | Catálogo corporativo com categoryId/q e headers; versão preservada com grupos/regras/autoria/data. Rascunho privado versionado aceita definição incompleta; replay recupera snapshot original, conflito exige escolha explícita. Interface em `/checklists/catalogo` para técnico e gestor; publicação preserva versões de execuções anteriores. |
| Ordens | `GET/POST service-orders`, detalhe, history, POST cancel | Projeção com código, responsável, revisão atual, contexto e tempos; início/conclusão observáveis; filtros de tela, enums, pesquisa e paginação documentados. |
| Revisão | POST `service-orders/{orderId}/revisions`, GET `service-orders/revisions/{id}`, content, pending | Adaptador de execução usa histórico para selecionar revisão corrente e carrega conteúdo/pending. Content inclui `checklist: {id,number,name}` da versão preservada. Identificação de frota/equipamento/categoria e responsável vem de context da OS; ausência é explícita, sem inferir executor pelo autor. |
| Respostas | POST `service-orders/revisions/{id}/answers` | `{expectedVersion,responses}` conforme `RevisionDetails.Response`; converter condições, notas e IDs do domínio web; sem PUT legado. |
| Fotos | POST `service-orders/revisions/{revisionId}/items/{itemId}/evidence`; GET `service-orders/evidence/{id}`; POST `service-orders/revisions/{revisionId}/evidence/{id}/remove` | Upload multipart `id`, `expectedVersion`, `file` retorna revisão atualizada. Remoção usa `{expectedVersion,reason}` e recibo imutável `{revisionId,version}`; replay idêntico recupera a versão original, outro comando conflita. Content separa evidências ativas de removedEvidence. Substituição é retirada seguida de upload com UUID novo; download retirado retorna 404. Consulta web sob demanda recupera PNG/JPEG com ator, valida tipo/assinatura de bytes, cria Blob para visualizar/abrir/salvar e revoga ao sair. Modo demo não oferece download central. |
| Medições/local/operador | POST `service-orders/revisions/{id}/preparation`; GET content retorna preparation | Comando id/expectedVersion/location/operator/notes/hourMeter/odometer/observedAt; recibo revisionId/preparationId/version. Valores exatos como texto no web/leitura HTTP; local/operador até 200, notes até 4000. Horas até duas casas, km inteiros e não negativos. V23 conserva comandos e horário de recebimento, impede regressão/selagem e permite replay. V29 exige gestor/motivo na correção após selagem; V30 fixa aplicabilidade por modelo na revisão. A ficha consulta a projeção autorizada da última leitura. Reset físico permanece separado. |
| Finalização | POST `service-orders/revisions/{id}/seal`, `/confirmations` | Selagem `{expectedVersion,findings}` com classificações UUID; confirmação `{hash,intention}`. Definir conclusão de negócio e retorno recuperável de cada etapa. |
| Retificação | POST `service-orders/revisions/{sourceId}/rectifications` | `{id,reason}`; abrir revisão nova e preservar anterior/documento; não sobrescrever formulário confirmado. |
| NC | GET `nonconformities`, detalhe; POST assign/submit/review | Mapear estados e versões; review com cycleId obrigatório; Filtros/página/histórico, ações/evidências e reinspeções seguem os contratos E6 abaixo. |
| Agenda | GET/POST `schedule`, GET `/{id}`, `/{id}/history`; POST `/{id}/reschedule`, `/cancel`, `/restore`, `/cancellation-requests`, `/cancellation-requests/{requestId}/decision`, `/fulfill` | Datas ISO/UUIDs, expectedVersion e motivo; consulta pessoal por responsibleId. Atendimento exige OS COMPLETED compatível, revisão corrente confirmada e PDF emitido; preserva context.reportId. Replay não duplica histórico/outbox. Início de execução pela programação ainda pendente. |
| Liberação | Sem rota identificada | Contrato novo com decisão/motivo/ator/instante/versão e histórico; regra de impedimento por NC. |
| PDF | POST `reports/revisions/{revisionId}`; GET `reports/{id}/file` | Descoberta do documento pelo detalhe/histórico; fetch binário; download/preview, erro e emissão idempotente. Documento de programação é extensão. |
| Notificações | GET `notifications`; POST `/{id}/read` | Contador/paginação conforme necessidade, links para origem, consulta periódica com cancelamento; não exigir WebSocket para caixa funcional. |
| Home/conclusões/panorama | GET `indicators` | Confrontar campos/denominadores por card com `DashboardResponses`; completar somente as projeções faltantes e detalhamento, respeitando frente histórica. |
| Radar | GET `indicators/radar`; POST `.../records`; GET `.../records/{id}` | Formulário de totais mensais + causas + sourceReference; filtros [from,to) mensais e horizonHours; série/lacunas/Pareto/R(t)/origem, sem fixtures. |
| Offline | POST `sync/devices`, `sync/operations` | Preparação/download incremental e compatibilidade dos comandos suportados precisam auditoria do codec; fila durável de edição/arquivos e ACK central. |
| Preferências/admin | Cadastros de usuário/frente e referências; preferências web locais | Definir efeito real por controle; tema permanece local; avisos centrais por usuário só quando backend consumir preferência; resumo externo não entregue não pode anunciar sucesso. |

## Requisitos transversais de DTO e UI

**Continuidade da execução (E5/UI027).** Não há endpoint duplicado de inspeção offline. A preparação da revisão existente conserva IDs e versão-base. Respostas enfileiradas usam `POST sync/devices` e `POST sync/operations` (`SAVE_ANSWERS`, resultado JSON textual); preparação e fotos mantêm seus comandos HTTP idempotentes e UUIDs originais. Apenas `APPLIED` com a versão esperada confirma o comando, depois de persistir recibo no IndexedDB. `CONFLICT`/`REJECTED`, incluindo respostas HTTP 200 do protocolo, exigem resolução explícita. Exportação inclui snapshot, bytes e recibos; descarte arquiva a fila somente após confirmação e leitura central bem-sucedida, recusando edição concorrente. [Contrato e limites web](../../docs/offline-guide.md).

**Medidores por modelo (E5, V30).** `GET /api/v1/catalog/models/{modelId}/meter-policy` devolve `{id,version,hourMeter,odometer}`. Sem configuração, o UUID é nulo, a versão é zero e os modos são `UNCONFIGURED`. O POST exige gestor, UUID de comando, `expectedVersion`, os dois modos e `reason`. Os modos graváveis são `NOT_APPLICABLE`, `OPTIONAL` e `REQUIRED`. Reenvio idêntico recupera o recibo. Mudança na mesma versão-base recebe 409.

O conteúdo da revisão inclui `meterConfiguration`. O PostgreSQL fixa a configuração na criação e preserva a versão de origem na retificação. Preparação com medidor não aplicável recebe `METER_NOT_APPLICABLE`; selagem sem leitura obrigatória recebe `METER_REQUIRED`. A configuração registrada integra o manifesto das novas selagens. Revisões sem configuração mantêm o formato de manifesto anterior.

E3: `instruction` é opcional no item da publicação e no catálogo. O conteúdo da revisão devolve `instrucao` na ordem de grupos e itens do servidor. A V28 preserva NULL para versões sem instrução. Filtros de fabricante, categoria e modelo usam UUIDs da frota autorizada. A seleção de checklist consulta a elegibilidade pelo UUID do equipamento.

- Criar inventário campo a campo antes do adaptador de cada fatia: JSON real, tipo TS, nulo, enum, unidade, origem e regra de edição. DTO de transporte permanece em infrastructure/api; contrato consumido fica no domínio proprietário.
- Resposta vazia não equivale a falha de rede. Carregando, vazio, erro, conflito, pendência offline e sucesso central devem ser distinguíveis.
- Cliente precisa suportar JSON, 204, multipart, binário, cabeçalhos de paginação e AbortSignal. Evitar retry indiscriminado de escrita.
- Ordenação estável com desempate por UUID e filtros aplicados no servidor antes da paginação; busca por nome é busca, não identidade. Não consolidar várias frentes somando a mesma inspeção duas vezes.
- `ApiError` deve ser validado com corpos reais, incluindo erros de cabeçalho/UUID, Bean Validation, arquivo grande, tipo inválido, HTTP não JSON e exceção técnica. Logs incluem correlação, sem bytes de imagem.
- Catálogos necessários ao primeiro carregamento devem estar acessíveis antes de selecionar ator no modo MVP, limitados ao diretório operacional; não criar ciclo em que escolher usuário exige já enviar usuário desconhecido.

## Decisões a consolidar durante as tarefas de contrato

As decisões de NA, medição e liberação/reinspeção foram aceitas e estão registradas na spec e nas seções E3/E5/E6 deste contrato. Dados legados não recebem estado/prova inventados. Uma nova ambiguidade relevante deve ser resolvida antes da implementação dependente; propostas futuras não são aceite automático.
## Últimas leituras autorizadas do equipamento — E5

`GET service-orders/equipment/{id}/readings` retorna até uma leitura por medidor. Considera a preparação vigente de cada inspeção, usando a revisão mais recente que contém preparação. Escolhe o evento mais recente por observedAt e desempata pelo recebimento central e UUID. A consulta informa medidor, valor decimal textual, UUIDs de equipamento/ordem/revisão/preparação, frente histórica e instantes declarado/recebido. Exige acesso à frente atual do equipamento e filtra as frentes históricas e a propriedade das ordens antes de selecionar. Ausência retorna lista vazia. Leituras preservadas de OS cancelada permanecem fatos consultáveis.

## Correção de leitura em retificação — E5

Implementado no incremento da E5 com a V29. O teste do checkpoint reproduziu HTTP 200 em vez de 403 antes da mudança. `InspectionPreparationIT` cobre gestor/motivo, replay, conflito por motivo e escrita SQL direta. Preparação web envia e consulta `correctionReason`. Evidências e validação de navegador constam no progresso.

O rascunho de uma retificação herda os medidores da revisão selada. Mudar leitura ou horário desse rascunho exige gestor autorizado na frente histórica. A decisão usa o comando existente `POST service-orders/revisions/{id}/preparation` com `correctionReason`, identidade estável e a versão corrente da revisão. O recibo revalida ator e motivo. A trilha conserva autor, instante, motivo e os valores registrados na preparação nova. Os valores e o manifesto selados continuam vinculados à revisão de origem. Mudanças apenas no contexto da preparação mantêm a mesma regra do rascunho. Troca física ou reset não é uma substituição de leitura selada.

## Consulta de ordens de serviço — E5

`GET /api/v1/service-orders` combina `q` com frente autorizada, equipamento, situação e intervalo de abertura `[from,to)`. Busca literal, sem diferenciar caixa, considera ID, frota, modelo do equipamento, checklist corrente e nome do responsável. O servidor aplica os filtros antes de contar e paginar. `sort=oldest` conserva a ordem atual por abertura e UUID. `sort=latest` inverte essa ordem. Respostas de lista e detalhe preservam o ID, número e versão da revisão corrente em `context` quando houver revisão.

## Origem da programação — E4

Reserva de rotina omite `nonconformityId`. Ao agendar diretamente de uma NC central, `POST /api/v1/schedule` envia o UUID da NC e o UUID do seu equipamento. O equipamento fica fixo no formulário de ocorrência. O servidor valida acesso e compatibilidade no comando existente. `context.nonconformityId` distingue ocorrência de rotina também após reprogramação e recarga. A V17 já armazena esse vínculo.

A agenda pessoal reutiliza `GET /api/v1/schedule` com `workFrontId`, `responsibleId` e limites de dia, semana ou mês no fuso de Recife. Cancelar a OS usa `POST /api/v1/service-orders/{id}/cancel` com a versão da ordem. Depois disso, o gestor pode cancelar a programação com seu próprio UUID e versão. O vínculo histórico permanece consultável em `schedule/{id}/execution`.

## Início pela programação — incremento MVP02/MVP03

`POST /api/v1/schedule/{id}/start` recebe `{expectedVersion,checklistVersionId}` e retorna `{orderId,revisionId,checklistVersionId,actorId,baseVersion}`. Todos os IDs são UUIDs. A resposta é um recibo preservado da abertura, e baseVersion representa a versão da programação recebida no comando. O vínculo é consultado em `GET /api/v1/schedule/{id}/execution`, com 200 no mesmo formato ou 204 quando ainda não há execução. O acesso revalida ator/frente e propriedade da programação.

O início exige responsável da programação, estado RESERVED, equipamento ativo na frente preservada e checklist publicado compatível. Uma versão previamente fixada pela reserva deve ser usada. Os erros incluem 403 EXECUTOR_FORBIDDEN, 409 VERSION_CONFLICT/SCHEDULE_CLOSED/SCHEDULE_FRONT_CHANGED/IDEMPOTENCY_CONFLICT e 422 CHECKLIST_INELIGIBLE/CHECKLIST_INCOMPATIBLE. Reserva iniciada recusa cancelamento isolado/reprogramação com 409 SCHEDULE_STARTED. O atendimento da reserva exige a OS vinculada. Os contratos de confirmação e PDF permanecem aplicáveis.

`ScheduledOrders` é a porta pública de Execução consumida por Agenda para abrir OS/revisão e iniciar a ordem dentro da transação local do comando. Agenda escreve execucao_agendamento e mantém unicidade por reserva, OS e revisão. Retorno perdido conserva resultado, sem criar uma segunda OS.

Se a OS iniciada for cancelada pelo gestor, a reserva pode ser cancelada com seu comando versionado. Seu vínculo histórico continua preservado e a reserva encerrada exige nova programação para outra execução. O banco recusa restauração de reserva com execução já cancelada.

## Conclusão pela interface — MVP03/MVP05

O formulário compartilhado habilita revisão/conclusão quando respostas e arquivos já foram recebidos e os requisitos locais estão resolvidos. A API revalida as pendências ao selar. Cada item não conforme recebe UUID de anomalia, componente, tipo de defeito, criticidade escolhida explicitamente e descrição. Os UUIDs e a versão-base são preservados depois de iniciar o envio.

O caso de uso web coordena os contratos existentes de selagem, confirmação do hash, conclusão da OS, emissão idempotente de documento e atendimento da programação vinculada. Cada comando mantém sua transação no backend. A interface só anuncia conclusão com PDF/atendimento após obter todos os resultados requeridos. Falha posterior à conclusão da OS permite retomar o documento sem repetir a conclusão. Perder a resposta da selagem reenvia as mesmas classificações; revisão já selada consultada após recarga permite retomar confirmação e documento.

Durante a revisão e o envio, respostas e classificações ficam protegidas contra edição. O usuário pode voltar à edição antes de enviar. Depois de uma falha, pode retomar o comando preservado ou descartar explicitamente a classificação e recarregar a revisão central. Conflito não troca silenciosamente a versão-base. Download usa Blob com ator e valida conteúdo PDF, com retry acionável e revogação da URL ao sair. A emissão documental e a conclusão da inspeção não registram liberação automática do equipamento.

## Atualização das consultas após comandos — UI003

| Comando | Atualização existente | Aceite residual |
| --- | --- | --- |
| Criar, editar, transferir, baixar ou reativar equipamento | A tela de frota aguarda a escrita e consulta a representação central antes de atualizar a seleção e exibir sucesso. | Conciliar lista paginada, totais, histórico e referências nas telas que consomem frota. |
| Reservar, reprogramar, pedir ou decidir cancelamento | Os fluxos de agenda central trabalham com IDs e versões e atualizam suas consultas após confirmação. | Propagar para calendário, agenda pessoal e quadro de equipe, incluindo a origem por NC. |
| Salvar, selar, concluir ou retificar inspeção | O checklist usa a revisão retornada e retoma estado/documento pelos IDs centrais. | Conciliar com lista de inspeções, pendências e indicadores após cada comando. |
| Atribuir, submeter ou decidir ciclo de NC | O tratamento central atualiza o detalhe com o resultado do comando e informa a tela consumidora. | Conciliar lista, histórico, alertas e indicadores para a mesma população autorizada. |

Na troca de frente ou ator, o cliente aborta consultas e descarta respostas e erros obsoletos. Após ACK, cada tela deve atualizar as consultas consumidoras sem depender de eventos de armazenamento. Os indicadores que ainda leem fontes locais permanecem fora da cobertura integrada desta fatia.

UI003 — o transporte incrementa uma geração de gravações somente após ACK válido no contexto corrente. Consultas centrais de inspeções, agenda e planejamento observam essa geração e cancelam a consulta anterior ao atualizar. GET, recusa HTTP, corpo inválido e contexto substituído não confirmam gravação. A edição de revisão e de cadastro conserva o estado local e seus controles de reconciliação; os comandos próprios já consultam o retorno central.

Histórico central da E2 (15/12/2026): detalhe de equipamento usa GET catalog/equipment/{id}/allocations ({id,workFrontId,startedAt,endedAt}) e /history ({actorId,action,reason,version,occurredAt}). Ausência de endedAt representa lotação aberta; histórico autorizado pelo servidor. Não converter IDs em nomes presumidos. Cliente cancela/descarta resposta ao trocar equipamento/versão; erro permite retry sem alterar cadastro.

V26 / E2 (15/12/2026): identificação opcional acrescenta manufactureYear (integer 1–9999 ou null) e internalCode (texto até 160 ou null). Código preserva caixa, remove espaços das bordas e não modifica a série física. POST create/edit recebe ambos em identification; GET detalhe devolve no mesmo objeto, lista devolve na raiz. Legado sem dados permanece null; transferência e ciclo cadastral preservam os campos. A V14 permanece intacta e mantém série globalmente única.

Administração mínima E2: POST catalog/work-fronts {id,code,name}, POST catalog/users {id,subject,name,role?,workFrontId?}, POST catalog/users/{userId}/work-fronts/{frontId}. Exigem ator gestor; vínculo e usuário com frente revalidam o acesso contextual. Frente nova associa o criador; replay de frente existente não concede acesso novo. Corpo divergente no UUID de usuário/frente retorna 409 IDEMPOTENCY_CONFLICT; perfil inválido retorna validação. Usuário/perfil/vínculo e frente/vínculo do criador têm transação local. O web usa subject=UUID estável no modo declaratório e conserva o payload até ACK. Campos não são reaproveitados para login remoto.

## E6 — consulta e histórico de NC

GET `/api/v1/nonconformities` preserva a resposta como array e passa a retornar `X-Total-Count`, `X-Limit`, `X-Offset`, `X-Has-Next`. Filtros opcionais: `responsibleId`, `status`, `q` (busca literal sem interpretar `%`/`_` como curingas), `equipmentId`, `severity`, `from` inclusivo e `to` exclusivo pelo instante central de abertura. A autorização pela frente histórica precede a consulta.

GET `/api/v1/nonconformities/{id}` acrescenta `cycles`, ordenado por número: identidade, início/submissão/encerramento, ações com executor e instantes e decisão com verificador/observação/instante. Ciclos reprovados permanecem consultáveis. A lista não carrega as ações completas; o detalhe por UUID fornece esse material. A URL web `/nao-conformidades/{id}` abre o tratamento central para os perfis gestor e técnico, respeitando atribuição e separação entre executor e verificador. Os filtros de NC `buscaNC`/`situacaoNC` são recuperáveis pela URL da lista.

### Comprovação da correção

POST `/api/v1/nonconformities/{id}/submit` aceita JSON com `absenceReason` opcional ou multipart com `expectedVersion`, `description`, `startedAt`, `evidenceId`, `file` e justificativa opcional. PNG/JPEG são decodificados e verificados, até 10 MB/25 MP; o MIME deriva dos bytes. NC HIGH/CRITICAL exige foto ou justificativa, senão 422 `CORRECTION_EVIDENCE_REQUIRED`. Arquivo, ação, submissão, versão da NC, histórico e outbox compartilham a transação.

Cada ciclo devolve `absenceReason` e `evidence` (id, name, contentType, sha256, uploadedAt). GET `/api/v1/nonconformities/{id}/evidence/{evidenceId}` recupera os bytes sob autorização da frente histórica e verifica o alvo NC/ciclo. Outra frente recebe 403 e outro alvo, 404. V31 preserva bytes/hash/uploader e congela o material e o encerramento do ciclo. V9 continua protegendo as ações, decisões e independência do verificador. Ciclos legados não recebem prova inventada.

### Reinspeção vinculada e liberação — E6

GET `nonconformities/{id}/reinspection-candidates?limit=100&offset=0` retorna revisões elegíveis (`revisionId`, `orderId`, `inspectorName`, `completedAt`). Uma página menor que limit encerra a consulta. POST `nonconformities/{id}/reinspections` recebe `expectedVersion` e `revisionId`; retorna o detalhe atual com `reinspections`. V33 protege compatibilidade e imutabilidade, e a unicidade NC/resposta permite replay sem duplicação. Vínculo não aprova ciclo nem autoriza uso. O detalhe acrescenta `sourceRevisionId` para abrir a revisão exata de origem e `currentRevisionId/currentRevisionStatus` como contexto para o fundamento da decisão operacional.

GET `catalog/equipment/{id}/release?limit=50&offset=0` retorna `equipmentVersion`, `state` (UNRECORDED/BLOCKED/RELEASED), `reason`, `latestDecision`, `restrictedHistory`, `evaluatedAt` e `history` paginado. Autoriza a frente atual do equipamento e filtra o histórico pela frente de cada decisão antes de paginar. Causas: NO_DECISION, DECISION, ACTIVE_HIGH_NONCONFORMITY, NEW_IMPEDIMENT, EQUIPMENT_INACTIVE, REACTIVATION_REQUIRES_DECISION, BASIS_SUPERSEDED.

POST `service-orders/revisions/{id}/release-decisions` recebe `id`, `expectedEquipmentVersion`, `released`, `reason`. Gestor, frentes do fundamento/equipamento e revisão corrente selada são verificados. Replay com mesmo ator/carga recupera o recibo antes de revalidar a vigência do fundamento; UUID com carga divergente gera 409. Nova decisão concorrente usa a versão do equipamento e serializa equipamento → ordem → revisão. NC alta/crítica ativa impede liberar (409 ACTIVE_HIGH_NONCONFORMITY), sem impedir a conclusão técnica da inspeção. V32 preserva decisão, auditoria e snapshot temporal `{version:1,facts:{NC_UUID:versao}}`, conferido contra a origem; não há liberação legada inventada. Escrita de equipamento/auditoria/decisão/outbox é uma transação local. A interface preserva comando/UUID por ator/frente/equipamento antes de enviar, usa exclusão entre abas, recupera ACK por reenvio após recarga e só descarta conteúdo local com confirmação e consulta central bem sucedida.

GET `service-orders/occurrences` recebe workFrontId, q, equipmentId, status (inclui UNCLASSIFIED), severity, from/to e limit/offset. Array com identidade `responseId:nonconformityId` (ou `responseId:unclassified`), responseId/revisionId/orderId/equipmentId, nonconformityId anulável, contexto e recordedAt. Headers X-Total-Count/X-Limit/X-Offset/X-Has-Next. Busca literal e filtros precedem a paginação; técnico vê somente ordens próprias, gestor vê a frente autorizada. Uma ocorrência usa resposta/revisão; NC é entidade de tratamento distinta. Filtros web: buscaOcorrencia/situacaoOcorrencia/equipamentoOcorrencia/criticidadeOcorrencia/inicioOcorrencia/fimOcorrencia; NC usa buscaNC/situacaoNC/inicioNC/fimNC. Dias da tela são inclusivos em America/Recife e convertidos para intervalo [from,to) em instantes. Resumo de NC informa a população completa da frente, independentemente do recorte da lista.

## E7 — caixa, preferências e eventos

GET `/api/v1/notifications` mantém array e aceita workFrontId opcional, unread booleano, type (até 100 caracteres), severity INFO/LOW/MEDIUM/HIGH/CRITICAL, from/to UTC em `[from,to)`, limit (1–100, padrão 50) e offset (>=0, padrão 0). Recorte autorizado por destinatário/frente precede filtros e paginação. Headers X-Total-Count/X-Unread-Count/X-Limit/X-Offset/X-Has-Next correspondem ao snapshot da consulta; unread conta não lidas no escopo/frente, independentemente dos demais filtros.

Cada aviso retorna id, orderId ou scheduleId (exatamente um), type, reason (anulável), createdAt, readAt (anulável), workFrontId, nonconformityId/revisionId (anuláveis), severity, aggregateId/aggregateVersion/occurredAt (anuláveis para legado). createdAt é recebimento central da inbox; occurredAt é o instante preservado do evento, sem backfill fictício. POST `/notifications/{id}/read` não recebe conteúdo de atualização; primeira leitura é preservada, reenvio não altera instante e outro destinatário/frente revogada recebe 404. Abrir lista/origem não marca leitura.

GET/POST `/notifications/preferences`: versão zero sem linha persistida, systemNotices=true, inspectionSummary=false, updatedAt=null. POST recebe expectedVersion>=0, systemNotices e inspectionSummary; retorna version/options/updatedAt. Replay idêntico da versão imediatamente produzida recupera resultado; outra carga/base retorna 409 VERSION_CONFLICT. Persistência é privada por ator. Preferências não apagam a caixa nem suspendem a preservação offline obrigatória.

GET `/notifications/summary?workFrontId=<UUID>` exige frente e propriedade autorizadas. Retorna enabled/asOf/openOrders/inProgressOrders/completedOrders/ordersWithNonconformities; desabilitado retorna contagens null. Contagens consultam OS centrais distintas, sem multiplicação por respostas/fotos. Tema e rascunho são locais; erro local após ACK central preserva a versão recebida e informa o resultado parcial. Sem consulta central válida, salvar/restaurar ficam indisponíveis até retry explícito.

A caixa aberta atualiza lista/resumo a cada 20 segundos sem consultas sobrepostas no recorte; sino consulta preferências/contador no mesmo intervalo. systemNotices desliga o contador automático do cabeçalho, preservando a caixa. Troca de ator/frente cancela e descarta retornos antigos antes de iniciar outra consulta ou persistir configuração local. Filtros/página vêm da URL. `/programacoes/{id}` consulta reserva e execução por UUID e preserva a NC de origem.

Fatos, audiência, link e deduplicação estão em [e7-events.md](e7-events.md). REPORT_AVAILABLE acompanha o primeiro PDF na mesma transação; reemissão recupera o documento. EQUIPMENT_RELEASED/BLOCKED conserva frente da decisão e revisão de fundamento, inclusive após transferência. SYNCHRONIZATION_CONFLICT acompanha recibo CONFLICT com origem autorizada; identidade do agregado representa dispositivo/operação. Nenhum desses avisos confirma entrega de push/e-mail.
