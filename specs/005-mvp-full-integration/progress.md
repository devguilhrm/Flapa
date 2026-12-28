# Progresso de implementação — Feature 005

## 27/12/2026 — E7 concluída; Onda 1 encerrada

**E1–E7 aprovadas.** Matriz e detalhamento reconciliados em **90 de 150 IDs concluídos e 60 abertos**. Encerrados INT075–INT081, UI035–UI036 e o restante de UI038. Relatório por ID em [e7-acceptance.md](e7-acceptance.md). Branch correta preservada: `feature/005-full-mvp-integration`. Próxima entrega é E8, ainda não iniciada.

A retomada começou com Git limpo, exceto `package-lock.json` não rastreado da raiz; HEAD 04788cf e commits da pausa conferidos. A execução conjunta dos dois métodos de MvpBrowserE2E passou com o isolamento de dados já preparado, conservando a assertiva de uma única conclusão do roteiro anterior. Typecheck/build e lint finais foram retomados; o teste de configurações exigiu apenas formatação, corrigida e comprovada pelo lint.

Na revisão dos controles, o roteiro foi ampliado para tema após recarga, nome/perfil reais, autosalvamento por contexto, restauração e cópia offline preparada com preferência desligada. Esse último cenário reproduziu uma falha real: respostas ficavam em memória e a fila permanecia vazia. Antes da alteração de produção, E2E e teste de hook observaram a falha esperada (zero chamadas de persistência). O ajuste mínimo em useExecucaoChecklist determina salvamento obrigatório quando continuidade.local=true, preservando o comportamento manual do rascunho central comum quando a preferência está desligada. O teste de ambos os modos passou, seguido de toda a suíte e dos dois E2Es. A preferência não foi removida nem a garantia offline enfraquecida.

Também foram caracterizados os controles de período/UTC/limpeza/paginação da caixa e a compatibilidade de eventos legados: ServiceOrderOpened sem audiência preserva somente o ator; demais fatos legados não consultam gestores atuais nem inventam occurredAt/aggregateId. Pequena revisão de formatação tornou legíveis os caminhos de documento, origem e conflito sem alterar comportamento. Não houve nova migration, dependência ou protocolo; V1–V34 foram preservadas.

### Gate observado sobre o estado final

| Execução | Resultado |
| --- | --- |
| target/e7-close-backend.log | **60 Surefire + 100 integrações**, zero falhas/erros/skips, BUILD SUCCESS. Inclui PostgreSQL/Kafka reais embarcados, arquitetura, legado, rollback, concorrência, offset e DLT/replay. |
| target/e7-close-web.log | **489 testes em 99 arquivos**, todos aprovados; inclui regressão da cópia preparada com preferência desligada e controles de filtro/UTC. |
| target/e7-close-browser.log | **2 MvpBrowserE2E**, zero falhas/erros/skips, BUILD SUCCESS. Notificações e roteiro operacional completo juntos com Spring/PostgreSQL/Kafka/Chromium reais. |
| target/e2e/notificacoes.log | Caixa por destinatário, NC crítica/faixa de 4 px, leitura/recarga, polling real da lista, origem NC/programação, tema persistido, restauração privada, autosalvamento por ator e troca real de contexto. |
| target/e2e/node.log | Jornada anterior preservada: publicação/agenda/inspeção/PDF/retificação, 105 equipamentos, tratamento/reinspeção/liberação e continuidade com processo reiniciado sem rede, arquivos, quota, duas abas, perda de ACK, recibos e conflito. A continuidade foi executada com autosalvamento comum desligado. |
| target/e7-close-build.log | `npm --prefix frontend run build` aprovado; inclui `tsc --noEmit` após a correção final e build Vite. |
| target/e7-close-lint.log | Formatação e arquitetura aprovadas, **385 arquivos** fiscalizados. |
| target/e7-close-affected-green.log | 26 testes afetados aprovados após a correção. Vermelho registrado em e7-close-offline-preference-unit-red.log, e7-close-offline-preference-red.log e e7-close-offline-preference-node-red.log. |

Capturas em target/e2e/notifications-{390,768,1440}.png e notifications-dark.png revisadas; sem overflow horizontal nos três tamanhos. Logs/capturas/bancos temporários continuam ignorados. A execução interrompida da pausa e a execução vermelha da nova regressão não foram contadas como aprovação; foram substituídas pelas reexecuções verdes acima.

Contrato, matriz de eventos, cobertura de telas, inventário, detalhamento e rastreabilidade foram conciliados. O inventário preserva os IDs históricos e acrescenta 18 entradas de controles e cinco fronteiras E7, sem declarar homologação global de UI001/UI040. Somente os dez IDs próprios da entrega foram encerrados. Tema/autosalvamento locais e preferências centrais têm seus efeitos definidos; disponibilidade na caixa e leitura não representam entrega externa.

Limites preservados: ADR005 mantém identificação operacional declaratória; não há login produtivo com senha/OIDC nem push/e-mail externo. A E7 não encerra documentos/revisões da E8, indicadores, offline integral da E11, CI remoto/deploy/backup da E12. Preview persistente não foi reiniciado; testes usaram ambientes isolados. `package-lock.json` preexistente da raiz ficou fora dos commits; commits finais locais por responsabilidade, sem push. Commits desta conclusão: f199f58 (legado/revisão backend), c331f62 (correção offline/controles/E2E) e checkpoint documental em commit próprio, consultar git log.

---

## 27/12/2026 — nova pausa solicitada na E7 após retomada; checkpoint atual

**E1–E6 preservadas; E7 continua parcial, sem gate final.** Branch real conferida: `feature/005-full-mvp-integration`. Nenhuma branch nova foi criada. Matriz permanece em **80 concluídos e 70 abertos**; nenhum ID adicional foi encerrado. Não iniciar E8. Pausa solicitada pelo usuário; registrar commits locais por responsabilidade, sem push. `package-lock.json` não rastreado da raiz é preexistente e permanece fora dos commits.

### Implementação preservada

- Frota emite EQUIPMENT_RELEASED/BLOCKED com audiência UUID de gestores, motivo e revisão de fundamento. Reenvio não duplica evento. Inbox valida frente contra a decisão imutável exata, inclusive depois da transferência, preservando a frente histórica da inspeção separadamente.
- Documentos emite REPORT_AVAILABLE junto ao primeiro PDF, com responsável/gestores da frente histórica. DocumentSource.Snapshot acrescenta orderId ao contrato Java. ReportService usa TransactionRunner; inserção concorrente recupera o documento vencedor e somente o documento novo produz evento. Falha de outbox desfaz o PDF; reemissão não altera os bytes anteriores.
- Sincronização emite SYNCHRONIZATION_CONFLICT junto ao recibo CONFLICT para o proprietário do dispositivo. OrderOperationExecutor.origin fornece OS/revisão/frente autorizadas por contrato público. Agregado do evento deriva do par dispositivo/operação, preservando a identidade composta do recibo. Origem inexistente conserva recibo sem fabricar aviso/link. Replay não emite outro evento.
- Relay trata também exceções Kafka síncronas ao enviar para broker inacessível, registra tentativa e preserva backlog. NotificationPipelineIT usa PostgreSQL/Kafka reais embarcados e comprova indisponibilidade/recuperação, queda após ACK antes da marcação, rollback de negócio, dois relays concorrentes, commit antes do offset e replay da DLT com identidade/carga originais.
- Caixa atualiza lista/resumo a cada 20 s, sem sobreposição inclusive se uma das consultas falhar enquanto a outra estiver pendente. Cancela timer/consulta e descarta retornos antigos. Sino não inicia consulta de contagem a partir de preferência recebida depois de trocar ator. Leitura permanece explícita.
- Configurações impedem gravação local tardia após sair/trocar contexto, distinguem sucesso central de falha de quota local, preservam versão central no retry, mantêm edição no conflito e desabilitam salvar/restaurar até consulta central válida. Descrição do toggle identifica o contador do cabeçalho. Tokens de criticidade foram corrigidos para os existentes; o navegador reproduziu faixa de 0 px antes da correção para 4 px.
- Novo roteiro frontend/e2e/notifications-flow.mjs cobre Kafka real, conclusão com NC crítica, leitura/recarga, preferências privadas, resumo, polling real da lista, programação exata com origem NC, troca de ator e capturas 390/768/1440. MvpBrowserE2E habilita Kafka e tem dois métodos/roteiros. Foram atualizados contratos, state-model, context-map, API guide, estrutura e DBML de V34; matriz de eventos em e7-events.md.

### Resultados realmente observados

| Evidência | Resultado |
| --- | --- |
| target/e7-resume-backend-gate.log | Verify completo: **60 Surefire + 99 integrações**, zero falhas/erros/skips, BUILD SUCCESS; inclui arquitetura e PostgreSQL/Kafka embarcados. Produção Java atual coberta. |
| target/e7-resume-web-final.log | **486 testes em 99 arquivos**, todos aprovados; inclui as alterações finais TypeScript. A correção posterior apenas de tokens CSS é coberta pelo navegador, não por esta suíte. |
| target/e7-resume-owners-pipeline.log | 12 integrações selecionadas aprovadas antes do verify completo. |
| target/e7-resume-browser.log | E2E de notificações isolado aprovado numa versão intermediária do roteiro; não substitui a execução conjunta final. |
| target/e7-resume-build.log | Tipagem/build aprovados numa versão intermediária, antes dos últimos ajustes de configurações. Os roteiros posteriores também geraram build Vite; falta repetir o gate final explícito. |
| target/e7-resume-lint.log | **Falhou** em formatação do novo teste de configurações; arquivos foram formatados depois, mas lint/arquitetura final não foram reexecutados. Não declarar aprovação. |
| target/e7-resume-visual-red.log | Reproduziu destaque com border-left-width 0 px, esperado 4 px; token CSS corrigido depois. |
| target/e7-resume-browser-final.log e target/e2e/{notificacoes,node}.log | Última execução conjunta **interrompida a pedido do usuário (exit 130), sem resultado final**. Roteiro de notificações registrou aprovação após correção visual/polling/troca de ator; roteiro operacional ainda estava em execução. Não contar como gate conjunto aprovado. |

Uma execução conjunta anterior falhou no roteiro operacional: `scheduling-flow.mjs:527` esperava uma inspeção concluída e encontrou duas por compartilhar dados com o cenário novo. Foi acrescentado `resetBusinessFixtures` em @BeforeEach, restrito ao banco embarcado exclusivo dessa classe, sem alterar a assertiva de negócio. A reexecução após esse isolamento é justamente a que foi interrompida. **Retomar por ela.** Não há alegação de regressão operacional corrigida sem prova final.

Regressões vermelhas/verdes e logs adicionais em target/e7-resume-{polling,settings,actor,overlap,release,document,sync,historical-release,pipeline}*.log. A primeira tentativa de integração no sandbox falhou ao abrir porta local (`SocketException: Operation not permitted`); as execuções posteriores autorizadas fora do sandbox produziram os resultados de negócio acima. Erro de ambiente não foi contado como teste vermelho.

### Ponto exato para retomar

1. Conferir git status/log e ler este checkpoint, tasks.md e e7-events.md. Preservar o lock não rastreado da raiz e V1–V34; nenhuma migration foi criada/alterada nesta retomada.
2. Reexecutar os **dois** métodos de MvpBrowserE2E com Node 22 e Kafka habilitado. Confirmar isolamento das populações e corrigir apenas falhas observadas. Último comando: `E2E_BROWSER_CHANNEL=chromium PLAYWRIGHT_BROWSERS_PATH=/tmp/flapa-e7-browsers ./mvnw -o -Daether.syncContext.named.factory=rwlock-local '-DargLine=-Xmx768m -Dspring.test.context.cache.maxSize=2' '-Dit.test=MvpBrowserE2E' -De2e.node=/tmp/flapa-e7-runtime/node_modules/node/bin/node test-compile failsafe:integration-test failsafe:verify`.
3. Reexecutar typecheck/build/lint/arquitetura frontend finais, sequencialmente. A suíte web completa e verify acima passaram; repetir cobertura adicional somente se houver alterações/falhas que a afetem.
4. Revisar a matriz por aceite, incluindo os controles e a política explícita de legado sem recipientIds (somente ServiceOrderOpened → ator; não reconstruir audiência antiga). Conciliar screen-coverage/control-inventory/tasks-detailed/task-mapping e relatório de aceite antes de fechar E7. Contagem permanece 80/70 até esse gate.
5. Revisar legibilidade/formatação dos incrementos Java densos preservados do WIP antes do encerramento. Não iniciar E8 durante esta pausa.

Nenhum preview persistente foi reiniciado/atualizado nesta retomada; os E2Es usam ambientes isolados. O teste conjunto ativo foi interrompido, sem iniciar outra validação após o pedido de pausa. Logs/bancos/capturas em target continuam ignorados e podem desaparecer; os roteiros/testes estão versionados. Commits desta pausa: a376832 (backend/pipeline/contratos) e 47ae8b8 (frontend/roteiros de navegador); checkpoint documental em commit separado, consultar git log.

---

## 27/12/2026 — pausa solicitada na E7; checkpoint para transferência de contexto

**E7 interrompida a pedido do usuário, sem gate final. E1–E6 preservadas.** Branch feature/005-full-mvp-integration. Matriz permanece em 80 concluídos/70 abertos; nenhum ID desta retomada é encerrado. Escopo E7: INT075–INT081, UI035–UI036 e avisos de UI038. O objetivo desta pausa é preservar alterações em commits locais e fornecer prompt de continuidade; sem push. Código preservado em 47b2e80 (backend) e 0b96d98 (frontend); checkpoint em commit documental separado.

Backend implementado: V34 cria preferencia_notificacao e amplia notificacao com frente histórica, NC/revisão, severidade e metadados do evento; backfill somente de frente derivável, sem inventar instante histórico. Leitura é monotônica e o conteúdo da notificação é protegido. GET/POST notifications/preferences tem opções privadas, versão e recuperação de reenvio idêntico na versão imediatamente produzida; divergência conflita. GET notifications mantém array, acrescenta filtros/headers X-Total-Count/X-Unread-Count/X-Limit/X-Offset/X-Has-Next. GET notifications/summary consome a preferência e conta OS centrais autorizadas por frente/propriedade. POST /{id}/read revalida destinatário/frente e preserva primeira leitura.

Eventos implementados: NonconformityEvents congela audiência de abertura/submissão/reinspeção para gestores e atribuição/aprovação/reprovação para o responsável; JdbcNonconformityRegistration emite abertura nova na transação da selagem. InspectionOutcome é contrato público de Tratamento consumido por OrderService para destaque de conclusão com NC e revisão exata. Auditoria da OS permanece no repositório; emissão da outbox foi movida à aplicação. Agenda conserva destinatários e acrescenta frente ao envelope. JdbcEventOutbox acrescenta schemaVersion=1, aggregateId e occurredAt. Inbox usa audiência explícita, valida origem/frente/NC/revisão e conserva fingerprint do conteúdo processado; replay divergente é recusado. Compatibilidade mantém construtor antigo de NotificationEvent. **Ponto a revisar:** eventos sem recipientIds atualmente só conservam fallback ServiceOrderOpened→ator; demais ficam sem nova notificação. Revisar os fatos legados e documentar política antes do gate, sem inventar audiência histórica pelo cadastro atual.

Frontend implementado: capacidade modules/notificacoes/caixa, composição notificacoes.ts, rota /notificacoes, badge no cabeçalho, filtros/paginação pela URL, leitura explícita e links por UUID. /programacoes/:id abre dados centrais da reserva e execução vinculada. Configurações passam a ler/gravar avisos/resumo no servidor; nome/perfil vêm da sessão; técnico acessa suas preferências. Tema permanece visual local. Autosalvamento usa chaveContextual por ator/frente e não deve retirar a preservação obrigatória da cópia offline preparada. Sino consulta preferências/contador a cada 20 s com cancelamento; a lista tem atualização manual e por gravações. **Ainda revisar** atualização periódica da lista, estados de erro/conflito/parcialidade ao salvar preferências e isolamento entre atores em cenários completos.

Resultados observados: target/e7-owner-events-green.log aprovou 6 integrações (5 NotificationIntegrationIT e 1 cenário de avisos de SchedulingIntegrationIT), zero falhas/erros/skips; inclui preferências, 105 avisos, resumo, audiência nativa/replay e emissão HTTP de NC/atribuição/conclusão. Não é teste do percurso Kafka real: alguns cenários invocam NotificationListener diretamente. target/e7-ui-affected.log aprovou 23 testes web em 3 arquivos, incluindo App, preferências existentes e caixa. Regressões vermelhas/verdes em target/e7-{preferences,inbox,audience,owner-events,profile,navigation}-*.log. Na pausa, tipagem/build/lint aprovados; arquitetura fiscalizou 385 arquivos (target/e7-pause-types.log, e7-pause-build.log, e7-pause-lint.log). Nenhum verify completo, suíte web completa, teste visual ou E2E de notificações foi aprovado nesta E7. O gate E6 anterior não vale como gate E7.

**Próximo trabalho:** completar inventário/matriz dos eventos e destinatários e revisar emissão ainda genérica de liberação/bloqueio, ausência de aviso documental e conflito de sync conforme aceites; revisar compatibilidade de eventos antigos; ampliar testes de rollback, duas sessões, quota/falha de configuração, ator anterior, origem de programação e toggles. Provar Kafka indisponível sem perder negócio, falha após envio/antes da marcação, concorrência/ordem por agregado, commit antes do offset e replay da DLT com identidade original. Só depois executar verify completo, frontend completo/typecheck/build/lint e E2E real ampliado; atualizar contratos/modelo/matriz por aceite comprovado, fechar E7 e seguir E8–E12 na ordem. Não iniciar E8 enquanto E7 estiver aberta.

Preview para o usuário: frontend ativo em http://127.0.0.1:5173/login, backend em 127.0.0.1:8090, Kafka embarcado em porta dinâmica (37541 nesta execução). Banco PostgreSQL embarcado próprio persistido em target/mvp-preview-postgres. Diretório via proxy foi consultado com sucesso: Gestor MVP/Técnico MVP e Frente MVP, sem senha; ADR005 continua valendo. Não se usou o PostgreSQL instalado em 5432, pois falta configuração BANCO_* e o papel do usuário do SO não existe nesse banco. Launchers temporários ignorados: target/LocalMvpPreview.java e target/e7-preview.args; logs e dados também ignorados. Backend não tem hot reload: reiniciar conscientemente após mudanças de Java. Conferir processos/portas antes de subir outro. Node temporário /tmp/flapa-e7-runtime/node_modules/.bin/node (22.24.0); Chromium instalado em /tmp/flapa-e7-browsers. Os caminhos temporários podem desaparecer; não são requisito versionado de execução.

V1–V33 não alteradas. V34 aplicada no preview persistente; preservar checksum e usar migration nova para nova evolução. package-lock.json preexistente da raiz permanece fora dos commits. O prompt reproduzível de contexto está em [e7-handoff.md](e7-handoff.md).

---

## 27/12/2026 — E7 retomada a partir do checkpoint E6

Branch feature/005-full-mvp-integration, HEAD inicial 8c39dd8. E1–E6 preservadas; E7 em execução. Matriz permanece em 80 concluídos/70 abertos até verificar os aceites integrais. Escopo: INT075–INT081, UI035–UI036 e avisos de UI038. package-lock.json não rastreado da raiz preservado.

Auditoria inicial: relay/inbox/Kafka e avisos de agenda existentes; frontend ainda sem caixa. Preferências são locais/globais e avisos/resumo não têm efeito central. Eventos genéricos de OS não selecionam gestores corretamente, e abertura de NC não possui evento próprio. Início pelos contratos, regressões de preferências/caixa e emissão pelo proprietário. A entrada operacional E1 seleciona ator/frente; autenticação individual com senha permanece fora do escopo segundo ADR005. Frontend/backend estavam parados; PostgreSQL local respondeu, mas não há configuração BANCO_* no repositório e o usuário do sistema não tem papel PostgreSQL. Isso não impede testes com banco isolado.


## 26/12/2026 — E6 concluída; checkpoint para E7

**E1–E6 aprovadas; esta execução encerra somente E6.** Matriz e detalhamento reconciliados: **80 de 150 IDs concluídos e 70 abertos**. Foram encerrados INT002, INT026, INT059–INT068, UI029 e UI030 (14 IDs). UI038 passa a parcial: liberação concluída; caixa/avisos seguem na E7. E7 permanece notificações/configurações e E8, documentos/revisões. Onda 1 ainda exige E7. A pausa anterior da E6 foi superada por este checkpoint.

Entregue: painel de liberação na ficha do equipamento, execução e detalhe NC; comando durável por ator/frente/equipamento e exclusão entre abas; replay de UUID/carga após ACK perdido e recarga; descarte local exige confirmação e consulta central. NC alta/crítica ativa bloqueia liberação. Resolver NC, reativar cadastro ou concluir inspeção não autoriza uso por consequência. Versão/auditoria/decisão/outbox são atômicas; concorrência admite uma decisão e rejeita a outra. Snapshot e histórico permanecem imutáveis/autorizados por frente, inclusive após transferência.

Reinspeção explícita usa outra inspeção concluída, revisão corrente selada/confirmada e resposta conforme do mesmo equipamento/item. V33 valida compatibilidade e preserva o vínculo único; replay não duplica e resultado conforme não encerra NC automaticamente. Aprovação independente sobre o ciclo corrente permanece obrigatória. Consulta de ocorrências passou a identificar resposta/revisão/vínculo, inclusive resposta ainda sem NC; a lista de NC mantém sua população própria. Busca, equipamento, criticidade, situação e período precedem paginação; critérios retornam pela URL. O detalhe abre sourceRevisionId para preservar a origem após retificação.

Evidências observadas: 472 testes web/96 arquivos (target/e6-gate-web.log); 91 testes afetados/26 arquivos após o último ajuste (e6-final-affected-web.log); tipagem/build/lint e 375 arquivos na arquitetura aprovados (e6-final-types.log, e6-final-build.log, e6-final-lint.log). Verify completo: 60 Surefire + 87 integrações, zero falhas/erros/skips (e6-gate-backend-final.log). Conferência posterior de imagem binária/OpenAPI, resposta sem NC e origem preservada: 19 integrações aprovadas (e6-final-contracts.log). O gate anterior identificou resumos OpenAPI ausentes; as operações foram documentadas e a regressão passou. A regressão de origem foi observada vermelha e verde (e6-source-revision-red.log/e6-source-revision-green.log).

E2E final com Chromium/backend/PostgreSQL reais aprovado (target/e6-browser-final.log): perfil gestor/técnico, duas tentativas, foto/bytes preservados após reprovação, consulta do estado após perda de ACK, justificativa, reinspeção vinculada, bloqueio explícito, aprovação sem liberação automática e liberação com ACK perdido/recarga/replay idêntico. Histórico final com somente duas decisões. Mantidas as regressões de agenda, frota acima de 100 registros e continuidade offline após reinício. Capturas responsivas em target/e2e/treatment-{390,768,1440}.png, sem overflow horizontal. As primeiras tentativas do roteiro falharam em seletores exatos de controles com valores; foram corrigidas antes da aprovação.

Contratos, arquitetura/context-map, modelo alvo, guia do projeto/API e rastreabilidade atualizados; relatório por ID em [e6-acceptance.md](e6-acceptance.md). V1–V32 preservadas; V33 nova sem backfill inventado. Sem dependência nova de produção/protocolo offline. O package-lock.json não rastreado da raiz foi preservado e fica fora dos commits. Commits locais: 2096906 (backend/contratos) e dfebccc (frontend/E2E); checkpoint documental registrado em commit próprio, sem push.

**Próxima retomada: E7 — INT075–INT081, UI035–UI036 e avisos de UI038.** Auditar eventos/destinatários/outbox/Kafka/inbox, caixa paginada/leitura/origem e preferências com efeito real; começar pelos aceites dessa entrega e seus testes. Não reabrir E6 sem regressão identificada. E7 não foi iniciada nesta execução e não há bloqueio de ambiente/regra registrado.

---

## 26/12/2026 — pausa solicitada na E6; checkpoint exato

Execução interrompida a pedido do usuário. E1–E5 aprovadas; **E6 parcial**, sem gate final; E7 agora é notificações/configurações e E8 é documentos/revisões. Matriz preservada em **66 concluídos / 84 abertos**. Alterações preservadas em commits locais, sem push. O package-lock.json não rastreado da raiz já existia antes desta execução e não integra os commits.

Implementado: consulta central de NC com filtros/totais, detalhe por UUID para gestor/técnico, ciclos/ações/decisões anteriores, descoberta das correções na agenda técnica e exigência de gestor na API de atribuição/verificação. Comprovação da correção: foto PNG/JPEG ou justificativa para alta/crítica, persistência por ciclo, download autorizado e material congelado. V31 nova preserva bytes/hash/ator/instante e impede alterações de material e encerramento; V9 existente continua protegendo decisões e autoverificação. V1–V30 preservadas.

Provas observadas: 463 testes web/92 arquivos e build aprovados antes da extensão de comprovação (`target/e6-sequential-web.log`, `target/e6-sequential-build.log`); verify com 60 Surefire + 86 integrações antes de V31/V32 (`target/e6-treatment-role-verify.log`); 13 integrações afetadas após comprovação (`target/e6-correction-proof-final.log`); tipagem e 83 testes de inspeções/23 arquivos (`target/e6-proof-types.log`, `target/e6-proof-web-affected.log`). O E2E da comprovação **passou** (`target/e6-correction-proof-browser.log`): perda de ACK após commit, recuperação, duas tentativas, foto preservada após reprovação, justificativa e download dos mesmos bytes, além das regressões central/offline. A anotação anterior de E2E em andamento foi superada por esse resultado.

**Ponto de interrupção:** backend inicial de liberação/bloqueio implementado, com V32 nova, EquipmentReleaseService/ReleaseRepository, OperationalDecision, EquipmentImpediments e coordenação de fundamento em ServiceOrders. GET `/api/v1/catalog/equipment/{id}/release`; POST `/api/v1/service-orders/revisions/{id}/release-decisions`. Teste integrado inicial aprovado (`target/e6-release-green.log`): recibo idempotente, NC ativa bloqueando, saneamento sem liberação automática e nova decisão explícita. Snapshot JSONB imutável de versões das NCs, frente histórica, substituição, auditoria e outbox foram ligados. V32 ainda requer auditoria completa, concorrência, escrita direta, baixa/reativação, autorização histórica e atualização de DBML/contratos/decisão arquitetural.

**Retomar pelo frontend da liberação.** O teste `frontend/src/modules/inspecoes/ocorrencias/tests/liberacao-detalhe.test.tsx` foi escrito e tem **2 falhas esperadas**, por ausência da região “Liberação de uso” e do campo “Decisão de uso” (`target/e6-release-ui-red.log`). Nenhuma produção frontend de liberação foi criada. Falta criar capacidade de liberação em Equipamentos (domínio/aplicação/infra/apresentação), composição e entrada pública para consumidores; ligar à NC, inspeção e ficha; persistir comando pendente por ator/frente/equipamento antes do HTTP, preservar UUID após ACK perdido/recarga e exigir resolução explícita para descartá-lo. Acrescentar currentRevisionId/currentRevisionStatus à projeção/DTO de NC para fundamentar a decisão em revisão corrente selada. Equipamento da execução ainda precisa de UUID no contrato web para ligar o consumidor da inspeção.

Depois: implementar reinspeção explicitamente vinculada (INT064), concluir filtros/projeções distintos de ocorrência e NC (INT060/UI029), auditar INT066–INT068/UI030/UI038 e os demais aceites da E6. Reexecutar tipagem, lint/arquitetura, suíte web completa, build, verify e E2E sobre o estado final; nenhuma aprovação anterior equivale ao gate atual. Não iniciar E7 sem encerrar E6. Não há bloqueio de ambiente ou decisão de negócio pendente registrada: esta interrupção foi solicitada pelo usuário.


## 26/12/2026 — prioridade E7/E8 alterada e E6 retomada

Por orientação do usuário, E7 agora contém notificações/configurações (INT075–INT081, UI035–UI036, recorte de UI038); documentos/acesso às revisões passam à E8. Onda 1 continua E1–E7. Histórico anterior conserva a numeração vigente em sua data. Execução retomada na E6 nesta mesma branch, a partir do gate E5 aprovado (66 IDs concluídos, 84 abertos). O package-lock.json não rastreado da raiz já existia na retomada e foi preservado.


### E6 — consulta, ciclos e acesso por UUID implementados

A API de NC agora aplica busca literal, equipamento, criticidade e período, além dos filtros de responsável/estado, antes da paginação. Mantém array e devolve metadados de total/continuidade. O detalhe recupera todas as tentativas, ações, executores, decisões e instantes; o ciclo corrente continua separado. A URL `/nao-conformidades/{id}` compartilha o tratamento entre gestor e técnico, respeitando atribuição e verificação independente. A busca/situação da aba NC ficam na URL e consultam o servidor. A lista percorre páginas centrais, sem limitar totais à primeira centena.

TDD: `target/e6-cycles-red.log` reproduziu ausência de cycles no JSON; `target/e6-filters-red.log` reproduziu ausência de metadados; `target/e6-nc-query-red.log` reproduziu filtros de NC não restaurados; `target/e6-nc-detail-red.log` reproduziu ausência de abertura do tratamento por ID. A primeira prova ampliada de paginação esperava que uma busca por nome de defeito ignorasse as outras NCs com o mesmo defeito; a fixture foi corrigida para buscar o texto específico das 104 cópias. Não foi alterada a semântica de busca para satisfazer a expectativa incorreta.

Validações: 462 testes web em 92 arquivos aprovados (`target/e6-web-all.log`); tipagem e lint/arquitetura aprovados, 362 arquivos fiscalizados (`target/e6-types.log`, `target/e6-lint.log`); verify aprovado com 60 Surefire + 85 integrações PostgreSQL/Kafka, sem falhas/erros/skips (`target/e6-backend-verify-confirmed.log`). E2E real aprovado: atribuição pelo gestor, duas submissões pelo técnico, reprovação/aprovação por outro ator, recarga e preservação das duas tentativas, além das regressões central/offline (`target/e6-browser-confirmed.log`). A primeira execução parou num seletor exato de label; o combobox foi selecionado por papel/nome na reexecução aprovada. Capturas a 390/768/1440 px em `target/e2e/treatment-*.png`, sem overflow horizontal. Nenhuma migration foi criada; V1–V30 preservadas.

Checkpoint de continuidade da E6: esta é a primeira fatia, **não o gate completo**. Próximos aceites: ações/evidências da correção (INT062), reinspeção vinculada (INT064), liberação/bloqueio separado e seus consumidores (INT066–INT068), além dos recortes de UI029/UI030/UI038. A descoberta na agenda técnica foi ligada na continuação abaixo. Matriz mantida em 66 concluídos/84 abertos até a revisão dos aceites integrais. Não foi iniciada implementação de E7/E8.

A continuidade acrescentou “Minhas correções” à agenda técnica, consultada por responsibleId e frente, com links para a NC exata e sem misturar NC resolvida/cancelada às pendências. Regressão vermelha em `target/e6-assigned-corrections-red.log`; 82 testes de inspeções em 22 arquivos aprovados (`target/e6-assigned-affected.log`), tipagem e lint aprovados, 363 arquivos (`target/e6-assigned-types.log`, `target/e6-assigned-lint.log`). A tentativa de executar suíte ampla e navegador em paralelo teve timeouts (Home/filtro de frota e recarga da inspeção); não representa aprovação do estado ampliado. Reexecução sequencial em andamento nos logs `target/e6-sequential-*`.

Também foi corrigida a exigência de gestor no caso de uso de atribuição/verificação: chamadas diretas por técnico no MVP eram processadas até buscar a NC. O vermelho HTTP observou 404 em lugar de 403 (`target/e6-treatment-role-red.log`). O caso de uso agora exige gestor antes de processar o comando. Verify completo aprovado com 60 Surefire + 86 integrações, zero falhas/erros/skips (`target/e6-treatment-role-verify.log`).

### E6 — comprovação da correção em implementação (INT062)

A continuidade aprovou a execução isolada com 463 testes web/92 arquivos e build (`target/e6-sequential-web.log`, `target/e6-sequential-build.log`), além do navegador central/offline incluindo descoberta da correção na agenda (`target/e6-sequential-browser.log`). Essas provas antecedem a extensão de comprovação abaixo.

A exigência de foto ou justificativa para NC alta/crítica reproduziu 200 em lugar de 422 (`target/e6-correction-proof-red.log`). O multipart ausente reproduziu 415 (`target/e6-correction-file-red.log`); apresentação de material e envio da foto tiveram vermelhos próprios (`target/e6-correction-material-ui-red.log`, `target/e6-correction-submit-ui-red.log`). A aplicação agora verifica fotos PNG/JPEG e preserva justificativa por ciclo. V31 é nova, local e ainda não compartilhada: conserva bytes/hash/ator/instante e congela material/encerramento; V1–V30 não foram alteradas. Reutilizada a validação nativa de imagens entre inspeção e correção em ImageVerification. O teste SQL de autoverificação confirmou a proteção já existente da V9 (BUILD SUCCESS em `target/e6-review-sql-red.log`; o nome do log não representa um vermelho observado).

Foram observadas falhas reais de escrita direta ao reabrir ciclo encerrado e inserir ciclo já submetido sem ação/material (`target/e6-closed-cycle-red.log`, `target/e6-direct-submit-red.log`); as duas entradas foram protegidas. Passaram 13 integrações PostgreSQL afetadas, inclusive imagens anteriores, bytes recuperados, outra frente negada e material congelado (`target/e6-correction-proof-final.log`); tipagem e 83 testes de inspeções/23 arquivos passaram (`target/e6-proof-types.log`, `target/e6-proof-web-affected.log`). A interface envia foto/justificativa e permite consultar/baixar prova por ciclo, preservando o conteúdo em erro de envio. O E2E de foto/ACK perdido está em execução em `target/e6-correction-proof-browser.log`; não confundir com o E2E anterior. A regressão completa final da E6 ainda depende de concluir os outros aceites.

Verificação solicitada pelo usuário sobre o checkout: reflog em 26/12 às 12:31:10 registra checkout da própria feature/005-full-mvp-integration para ela mesma, mantendo HEAD 8e0f2b0. O frontend pertence ao repositório da raiz, e os diffs/arquivos novos da E6 permaneceram presentes.


## 18/12/2026 — gate da E5 aprovado; pausa antes da E6

**E5 concluída no escopo de execução e continuidade preparada antecipada. Tarefa paralisada após os commits, conforme orientação do usuário.** E1–E5 conservam seus gates; a próxima entrega é E6, somente após nova orientação. O checkpoint único de tasks.md foi substituído pelo estado final, sem manter checkpoints antigos nesse arquivo. O histórico de progress.md foi preservado.

A revisão final e suas evidências por ID estão em [e5-acceptance.md](e5-acceptance.md). Encerrados INT044–INT049, INT055, INT057–INT058, UI027, UI033, INT092–INT093 e INT096. INT050–INT054/INT056 já encerrados foram preservados. A matriz contém 150 IDs, **66 concluídos e 84 abertos**. Tasks, detalhamento, matriz e cobertura de telas foram conciliados. UI029 permanece parcial para ocorrência/NC de INT059–INT060 na E6; seu recorte de OS foi validado. INT002 conserva liberação/reinspeção na E6. Isso não encerra E6/E7 nem a totalidade de MVP07.

Validações finais observadas: 458 testes web em 90 arquivos (`target/e5-close-web.log`); tipagem/build aprovados (`target/e5-close-build.log`); formatação/arquitetura aprovadas, 360 arquivos (`target/e5-close-lint-confirmed.log`); verify completo com Java 25, 60 Surefire + 85 integrações PostgreSQL/Kafka reais embarcados, zero falhas/erros/skips e BUILD SUCCESS (`target/e5-close-backend.log`); navegador central e offline com Spring/PostgreSQL/Chromium, 60 Surefire + 1 MvpBrowserE2E, sem falhas/erros/skips (`target/e5-close-browser-confirmed.log`). A execução de navegador confirma abertura avulsa após ACK perdido e recarga, mesma OS/revisão, preparação/medições/fotos, confirmação/documento e continuidade preparada com reinício de processo sem rede, quota, duas abas, recibos e conflito/exportação/descarte. A correção final de pendências está no commit 6277fc4.

A E11 conserva preparação ampla de atribuições, criação e finalização sem rede, cobertura integral dos comandos e políticas de atualização/retenção/limpeza. Seus IDs INT091/INT094–INT095/INT097–INT099 foram atualizados como parciais, sem fingir entrega integral. Não há prova de APK ou câmera física em aparelhos. Nenhuma migration, credencial ou dependência nova foi incluída no gate; V1–V30 preservadas. Não há pendências de reexecução da E5 e nenhuma implementação da E6 foi realizada nesta retomada.


## 18/12/2026 — retomada, pendências centrais e deduplicação de NA

O teste pendente foi reproduzido em `target/e5-resume-pending-red.log`. A fixture fornecia pendência central, mas montava o hook com a preferência demonstrativa padrão. Ela agora solicita o contexto central explicitamente; a regra que separa demonstração e operação foi preservada. Uma regressão adicional reproduziu duas mensagens para a mesma justificativa NA (`target/e5-na-dedup-red.log`). A mensagem local foi alinhada ao contrato central, permitindo a deduplicação existente sem apagar pendências adicionais nem sobrescrever respostas em edição.

A seleção aprovou 146 testes em 25 arquivos (`target/e5-resume-affected-green.log`). A suíte web completa aprovou 458 testes em 90 arquivos (`target/e5-close-web.log`). Build/tipagem passaram (`target/e5-close-build.log`). O lint inicialmente pediu formatação da fixture; após Prettier, formatação e arquitetura passaram, com 360 arquivos fiscalizados (`target/e5-close-lint-confirmed.log`).

O E2E ampliado ultrapassou a falha anterior da agenda. A primeira execução parou num seletor ambíguo entre instrução e pendência NA (`target/e5-close-browser.log`). O roteiro passou a distinguir esses elementos e verificar uma única pendência, que desaparece após a foto. Reexecução completa aprovada com Spring/PostgreSQL/Chromium: 60 Surefire e 1 MvpBrowserE2E, zero falhas/erros/skips, BUILD SUCCESS (`target/e5-close-browser-confirmed.log`). Inclui abertura avulsa com ACK perdido e recarga, roteiro central e offline com processo reiniciado, fotos, quota, duas abas, recibos e conflito/exportação/descarte reais. Verify completo aprovado com 60 Surefire e 85 integrações PostgreSQL/Kafka (`target/e5-close-backend.log`), zero falhas/erros/skips. Nenhuma migration, dependência ou produção Java foi alterada nesta correção.


## 18/12/2026 — checkpoint de interrupção solicitado durante a E5

Implementação interrompida por orientação do usuário, **antes do gate da E5**. E1–E4 continuam aprovadas; E6/E7 não foram iniciadas nesta retomada. A matriz INT/UI e `tasks-detailed.md` permanecem em **52 de 150 IDs concluídos, 98 abertos**: os novos aceites ainda não foram encerrados. Os arquivos desta retomada foram preservados em commits locais, sem push. Não considerar a E5 nem a continuidade offline concluídas.

O trabalho gravado amplia a continuidade da OS/revisão existente: identidade de dispositivo e contexto preparados, snapshot/respostas/preparação/fotos/fila em IndexedDB, UUID e versão-base, recibos de ACK, exportação dos bytes e resolução explícita de conflito, bloqueio de edição conforme estado, shell público disponível sem rede e retomada após reinício. A abertura avulsa online agora conserva o comando pendente antes do HTTP e o reenvia após perda de resposta. Também começou a conciliação de pendências centrais com as locais. Há ADR 008, guia offline, contratos e roteiro de navegador atualizados. Nenhuma migration ou classe Java de produção foi alterada nesta retomada.

**Evidência observada nesta retomada:** tipagem aprovada após a última alteração (`target/e5-pending-types.log`); 19 testes de abertura/retomada aprovados (`target/e5-opening-reload-green.log`); 94 testes de 18 arquivos aprovados antes da última mudança de pendências (`target/e5-opening-affected.log`). A versão anterior do roteiro central + offline passou com PostgreSQL e Chromium reais (`target/e5-gate-browser.log`), inclusive reinício, quota, duas abas, ACK perdido e conflito; o cenário offline isolado também passou (`target/e5-offline-browser-isolated-third.log`). Essas aprovações **antecedem** o último acréscimo ao roteiro de abertura e a conciliação de pendências.

**Ponto exato da interrupção:** a execução selecionada mais recente terminou com **94 aprovações e 1 falha em 18 arquivos** (`target/e5-central-pending-green.log`). Falha `useExecucaoChecklist.test.tsx`, cenário `preserva pendência central adicional sem sobrescrever a edição do item`: `pendenciasPorItem['item-1']` não contém `Classifique a anomalia antes de concluir.` após `carregar`; a regressão inicial tinha duas falhas (`target/e5-central-pending-red.log`), e o caso do facade de carregamento foi corrigido. O E2E ampliado para abertura avulsa com ACK perdido chegou à agenda, mas falhou em `frontend/e2e/scheduling-flow.mjs:157`, após recarregar a agenda do técnico: esperava 1 `article` e encontrou 0 (`target/e5-gate-browser-final.log`, `target/e2e/node.log`). O roteiro foi ajustado para aguardar a resposta da agenda e o link da reserva sobrevivente **depois** dessa falha, mas não foi reexecutado. Formatação e tipagem passaram; a suíte web completa, build, lint e `./mvnw verify` **não foram reexecutados** sobre o estado final.

**Retomada:** investigar a falha de pendência central no hook e a correspondência entre código/fixture, preservando pendências do servidor apenas enquanto o item não foi alterado; revisar a deduplicação da mensagem de justificativa NA. Reexecutar o teste selecionado, a suíte web completa, tipagem/build/lint e o E2E ampliado; corrigir falhas reais antes de declarar gate. Depois auditar INT044–INT049/INT055/INT057–INT058 e UI027/UI029/UI033, além do recorte offline antecipado INT092–INT096, confrontar matriz e evidências e fechar apenas IDs integralmente aceitos. UI029 e INT002 continuam transversais; INT094/095 exigem aceites adicionais da E11. Não avançar para E6 sem nova orientação.

## 17/12/2026 — checkpoint de pausa na implementação offline da E5

Pausa solicitada pelo usuário. E5 continua parcial; E1–E4 conservam seus gates; E6/E7 aguardam. Matriz preservada em 52 IDs concluídos e 98 abertos. O usuário determinou antecipar offline da UI027 antes da E6 e, quando E5 for concluída, registrar seu gate/commits e pausar. Os checkpoints antigos foram retirados de tasks.md; o histórico deste progress.md foi preservado.

Trabalho parcial gravado: continuar.ts coordena preparação da mesma OS/revisão, fila de respostas/fotos/preparação, estado SENDING/ACKNOWLEDGED/CONFLICT/REJECTED e preservação de conteúdo; continuidade.ts define seus contratos. continuidade-indexeddb.ts grava snapshot, bytes e operações na mesma transação, com índices por revisão/arquivo e escopo por ator/frente. continuidade-http.ts usa sync/operations para respostas e contratos idempotentes existentes para multipart/preparação. O conversor de respostas online foi compartilhado com sync. ContinuidadeChecklist já liga preparar/sincronizar; a página distingue salvamento local e bloqueia conclusão antes de sincronizar. Arquivos preparados podem ser consultados localmente; há serialização de exportação com base64. Nenhuma migration SQL foi criada ou alterada.

TDD observado: ausência do botão em `target/e5-offline-prepare-red.log`; recusa de foto offline em `target/e5-offline-photo-red.log`; preparação offline desabilitada em `target/e5-offline-preparation-red.log`. Núcleo inicial aprovou 6 casos em `target/e5-offline-core.log`. A primeira ligação aprovou 68 testes em 14 arquivos em `target/e5-offline-first-affected.log`. Após estender fotos/preparação, passaram 14 testes em 2 arquivos (`target/e5-offline-photo-preparation-green.log`) e `tsc --noEmit` terminou com saída 0. Os testes de aplicação usam fakes de portas; não representam comprovação integrada de IndexedDB, reinício ou rede offline.

Ainda faltam: ligar exportação/descarte explícito à apresentação; atualizar metadados/contagens de fila após gravações; habilitar restauração de contexto previamente preparado e carregamento da aplicação sem rede; revisar callbacks contra troca de ator/frente e disputas entre abas; comprovar preservação de arquivos/recibos e resolução de conflito em navegador real. Os métodos de exportar/descartar já existem no núcleo, mas ainda não são controles completos da interface. Formatação/lint/build/suíte web completa e E2E não foram executados após esta última extensão. Não confundir as aprovações anteriores de 431 testes e E2E com aprovação deste WIP offline.

Retomar por esse trabalho, sem iniciar E6. Base backend completa permanece aprovada em `target/e5-backend-review-final.log` (60 Surefire + 85 integrações PostgreSQL/Kafka); os commits anteriores c938616/a719926/2338035/21a84f3 registram reconciliação, indicação de salvamento, aceites de upload/medidores e decisão de antecipar offline. Esta pausa não encerra novos IDs.


## 17/12/2026 — offline da UI027 antecipado por decisão do usuário

O usuário escolheu antecipar o offline necessário à UI027 antes da E6, em vez de encerrar somente seu recorte online. Spec e tasks registram a decisão. E5 continua responsável por preparar a execução existente, manter UUID/versão, persistir edição/arquivos/fila por ator/frente, recuperar ACK e tratar conflito sem sobrescrita. Não criar segunda inspeção nem usar o adaptador demonstrativo como rascunho operacional. A E10 conserva seus demais aceites.

Referências inspecionadas: docs/offline-guide.md, SyncService, SyncController, JsonOperationCodec e OrderOperationAdapter. O protocolo suporta SAVE_ANSWERS com recibo durável; fotos usam multipart idempotente. Preparação não possui comando sync dedicado: reutilizar seu contrato HTTP idempotente ou evoluir o codec somente após regressão específica. A sessão hoje exige consulta online no reinício; abertura offline exigirá preparação explícita e restauração local segregada, sem dispensar revalidação no envio central.

Regressão completa atual do backend: 60 Surefire e 85 integrações PostgreSQL/Kafka, zero falhas/erros/skips, BUILD SUCCESS (`target/e5-backend-review-final.log`). Nenhuma produção offline foi alterada nesta decisão. Próximo passo: teste observável da preparação offline, depois armazenamento IndexedDB e fila atômica, integração da alternância à execução real e prova de reinício/ACK/conflito no navegador.


## 17/12/2026 — E5, aceites de upload e medidores encerrados

INT050, INT053 e INT054 encerradas após confrontar código e provas. A nova caracterização integrada `InspectionPreparationIT.preservesPngAndJpegBytesAndRejectsInvalidUploadsWithoutChangingRevision` envia PNG e JPEG gerados com ImageIO pelo multipart real, recupera exatamente os bytes e o MIME, recusa download por outro técnico e repete os comandos sem duplicar. Arquivos vazios, bytes HTML e arquivo acima de 10 MB recebem 422, mantendo a revisão 4 e somente duas evidências. Sem alteração de produção: a lacuna era a evidência JPEG explícita. Passaram 60 Surefire e 12 integrações de preparação com PostgreSQL, zero falhas/erros/skips, BUILD SUCCESS (`target/e5-evidence-formats.log`).

O adaptador multipart/versão e erros está coberto em evidencia-http.test.ts; o navegador real usa input de arquivo, download e substituição, conforme as execuções completas `target/e5-save-indication-browser.log` e `target/e5-reconciliation-browser-confirmed.log`. Os medidores contam com provas da V23/V29/V30, concorrência e sequência em InspectionPreparationIT; contexto/valores exatos, correção autorizada, obrigatoriedade/aplicabilidade, recarga, origem e ACK perdido estão demonstrados no navegador. Testes web, build e lint da base atual passaram com 431 testes em 88 arquivos e 350 arquivos na arquitetura, conforme seção anterior.

Matriz conferida: 150 IDs; agora 52 concluídos e 98 abertos. E5 ainda parcial: revisar os demais INT044–INT049/INT055/INT057–INT058 e UI027/UI029/UI033 antes de encerrar seu gate. E6 e E7 seguem na ordem acordada. Reset físico e offline durável não foram declarados entregues.


## 17/12/2026 — E5, indicação fiel do salvamento

O cabeçalho de execução agora anuncia salvo somente no estado Salvo. Durante edição, envio, conflito ou falha, informa origem e estado real, preservando as indicações local/central. O teste de interface reproduziu rascunho anunciado como salvo durante alteração pendente (`target/e5-save-indication-red.log`). Depois passaram 61 testes do módulo e a tipagem (`target/e5-save-indication-green.log`). A suíte completa aprovou 431 testes em 88 arquivos (`target/e5-save-indication-web-final.log`), e build/lint/arquitetura (350 arquivos) passaram (`target/e5-save-indication-build.log`, `target/e5-save-indication-lint.log`).

O E2E real aprovou a indicação central durante conflito sem anunciar salvamento e conservou a jornada de recuperação: 60 Surefire e 1 MvpBrowserE2E, zero falhas/erros/skips, BUILD SUCCESS em `target/e5-save-indication-browser.log`. UI027 avançou nesse recorte; o alternador offline continua uma dependência distinta e não foi declarado concluído. E5 permanece em revisão de aceites; E6/E7 não foram encerradas. A matriz conserva 49 IDs concluídos e 101 abertos.


## 17/12/2026 — E5, edição preservada na reconciliação indisponível

INT057 avançou: a recarga explícita após conflito agora só substitui revisão/respostas e limpa o comando de preparação quando a consulta central termina com sucesso. Falha de rede conserva a edição e o bloqueio de reenvio por conflito. Mudança de contexto continua descartando dados do contexto anterior. Vermelho observado: revisão tornou-se undefined em `target/e5-reconciliation-red.log`. A primeira tentativa de alteração não atingiu o bloco por diferença LF/CRLF; a correção efetiva aprovou 60 testes de execução em `target/e5-reconciliation-affected.log` e a tipagem.

Prova integrada: o roteiro grava preparação concorrente real, provoca 409 nas respostas, desliga a rede no contexto Chromium, pede recarga, confere observação local e conflito preservados e reconcilia com PostgreSQL após restabelecer a rede. A primeira execução falhou por seletor ambíguo de status/rodapé. O seletor corrigido passou no E2E completo: 60 Surefire e 1 MvpBrowserE2E, zero falhas/erros/skips, BUILD SUCCESS em `target/e5-reconciliation-browser-confirmed.log`. Não há respostas de sucesso simuladas nessa prova.

Regressão web completa: 430 testes em 88 arquivos aprovados (`target/e5-reconciliation-web-final.log`); tipagem/build/lint/arquitetura aprovados, 350 arquivos fiscalizados (`target/e5-reconciliation-build.log`, `target/e5-reconciliation-lint.log`). Contratos e ADR006 foram conciliados com V29/V30 e a projeção de leituras já implementadas. Não houve migration nova. E5 permanece aberta até revisar os demais aceites; E6/E7 ainda aguardam seu gate. Matriz mantém 49 IDs concluídos e 101 abertos.


## 17/12/2026 — retomada e verificação do checkpoint de medidores

Retomada do checkpoint fe52eb4. Sem alteração produtiva nesta verificação. A seleção de inspeções aprovou 72 testes em 19 arquivos, inclusive a pesquisa de NC anteriormente com timeout (`target/e5-resume-inspections.log`). A suíte completa executada sem Maven concorrente aprovou 429 testes em 88 arquivos (`target/e5-resume-web-all.log`). Nenhum aumento de timeout foi necessário. Tipagem/build e lint aprovados; arquitetura fiscalizou 350 arquivos (`target/e5-resume-build.log`, `target/e5-resume-lint.log`).

O E2E atualizado passou com Java 25, Spring, PostgreSQL e Chromium reais: 60 testes Surefire e 1 MvpBrowserE2E, zero falhas/erros/skips, BUILD SUCCESS (`target/e5-resume-browser.log`, `target/e2e/node.log`). A saída 1 do invólucro PowerShell corresponde a mensagens nativas em stderr; os relatórios registram sucesso. A prova cobre a entrada da OS por URL depois da correção 52a95b0 e preserva a jornada de medidores, retificação, confirmação e documento. Backend completo com 84 integrações permanece evidenciado na execução anterior; não foi repetido nesta verificação.

Próximo trabalho: revisar e implementar os residuais INT044–INT050, INT053–INT055, INT057–INT058, UI027/UI029/UI033 pelo código e contratos existentes, com TDD antes de produção. E5 permanece parcial; E6 e E7 aguardam seu gate. Matriz preservada em 49 IDs concluídos e 101 abertos. Esta verificação resolve as pendências de reexecução do checkpoint anterior e não representa conclusão da Onda 1.


## 17/12/2026 — checkpoint de pausa solicitado

E1–E4 aprovadas. E5 continua parcial, com 49 IDs concluídos e 101 abertos. A política por modelo foi ligada e validada. A regressão completa de backend passou com 60 Surefire e 84 integrações, sem falhas ou skips (`target/e5-meter-backend-final.log`). A concorrência de políticas comprova um vencedor e um conflito na mesma versão-base.

A última alteração corrigiu a entrada de uma OS operacional por URL, que consultava o modo demonstrativo quando essa preferência estava ativa. A regressão reproduziu `carregar('os-real',true)` e passou com `false`, junto do teste do painel de medidores, em 4 cenários (`target/e5-central-entry-green.log`). O roteiro de navegador foi adaptado para abrir a OS diretamente. Essa alteração posterior ainda exige reexecução do E2E.

A suíte web ampla anterior terminou com 427 aprovações e duas falhas (`target/e5-meter-web-all.log`). A falha da entrada operacional foi corrigida e revalidada na seleção acima. A outra foi timeout de 5 segundos em `InspecoesPagina.test.tsx`, no cenário de pesquisa de NC. Retomar reexecutando esse cenário e a suíte completa sem concorrência com Maven, depois build/lint e o E2E atualizado. Não apresentar essa suíte ampla como aprovada.

Após a verificação, revisar os aceites restantes da E5 e atualizar a matriz somente com evidências completas. E6 e E7 seguem após o gate da E5. Nenhum ID adicional foi encerrado nesta pausa.

## 17/12/2026 — retomada da E5, política de medidores por modelo

A V30 foi aplicada no PostgreSQL. A API liga o cadastro de políticas à preparação e à selagem. O conteúdo devolve a configuração da revisão, o manifesto registra a política configurada e a retificação herda a versão da origem. O painel de referências da frota carrega e grava a política por UUID de modelo. O formulário conserva o corpo no reenvio após perda de resposta. A preparação mostra a aplicabilidade e bloqueia a edição dos medidores não aplicáveis.

A primeira execução aplicou a migration e chegou até a retificação, onde a fixture usava o UUID da própria revisão de origem. Corrigidos o caminho canônico da retificação e o UUID da fixture. A reexecução observou 6 testes arquiteturais e 12 integrações aprovadas em `target/e5-meter-policy-verified.log`. Os vermelhos web reproduziram snapshot descartado e painel ausente. Os três cenários selecionados de UI passaram em `target/e5-meter-ui-verified.log`, incluindo reenvio do mesmo corpo. Build, tipagem e lint passaram. `target/e5-meter-integration.log` registra 10 integrações de preparação e 1 E2E real aprovados, com recusa da escrita direta de leitura não aplicável, configuração pelo gestor e ficha técnica recebendo e aplicando a política.

## 16/12/2026 — checkpoint de pausa solicitado durante a E5

E1–E4 aprovadas; E5 parcial; E6–E7 aguardam. Matriz preservada em 49 IDs concluídos e 101 abertos. Incrementos validados e commitados: `20fe78e` (gestor e motivo para leitura selada, V29) e `d5e6faf` (últimas leituras autorizadas na ficha). Evidências completas nas seções de progresso correspondentes: 60 Surefire + 81 integrações na correção; 9 integrações de preparação na projeção; 427 testes web e navegador real aprovados.

**Retomar na aplicabilidade de medidores por modelo.** O usuário confirmou não aplicável/opcional/obrigatório, legado não configurado e configuração preservada por revisão. A decisão está na spec. O teste `InspectionPreparationIT#snapshotsModelMeterPolicyAndRequiresApplicableReadings` reproduziu 404 em lugar de 200 em `target/e5-meter-policy-red.log`, antes da produção. Foram gravados os arquivos iniciais MeterConfiguration, ModelMeterPolicyRepository/Service, adaptadores HTTP/JDBC e V30__snapshot_model_meter_policy.sql. São WIP: não estão ligados à configuração Spring nem aos serviços de preparação/selagem/conteúdo. A V30 é nova e ainda não teve sua execução validada; V1–V29 não foram alteradas nesta fatia.

A interrupção ocorreu depois da gravação da V30 e antes das alterações de ligação e do comando de regressão; `target/e5-meter-policy-green.log` não existe. Nenhum teste verde da política foi observado. Antes de continuar, corrigir no novo teste a rota `/rectify` para `/rectifications`; revisar SQL, lock e contrato de leitura entre catálogo/revisão; ligar o bean e aplicar regras no núcleo Java, expor o snapshot em content e preservá-lo no manifesto. Depois implementar interface e completar testes de autorização, concorrência, SQL direto, replay, integração PostgreSQL e navegador. Atualizar contratos/DBML/ADR e rastreabilidade antes de encerrar E5; só então seguir E6 e E7. Não considerar esta política concluída nem iniciar pela E6.


## 16/12/2026 — E5, últimas leituras com origem autorizada

Implementado GET `/api/v1/service-orders/equipment/{equipmentId}/readings` pelo caso de uso de preparação. A consulta seleciona o estado corrente de cada inspeção e depois a leitura mais recente por medidor, pelo instante declarado e desempate central. Aplica acesso à frente atual e ao histórico, além da autoria para técnicos, antes de escolher a leitura. A ficha central da frota mostra valores exatos, os dois instantes e o link da revisão de origem, inclusive após recarga. Nenhuma migration aplicada foi alterada.

TDD: a integração reproduziu 404 antes do endpoint em `target/e5-latest-reading-red.log`; a interface reproduziu ausência da região em `target/e5-latest-reading-web-red.log`. Após implementação, passaram 9 integrações de preparação com PostgreSQL e 60 testes Surefire em `target/e5-latest-reading-scope.log`, incluindo chegada invertida, técnico sem autoria e transferência de frente. Suíte web completa: 427 testes em 87 arquivos aprovados em `target/e5-latest-reading-web-final.log`. Tipagem, build, formatação e arquitetura (348 arquivos) aprovados em `target/e5-latest-reading-build.log`. O navegador completo com Spring/PostgreSQL/Chromium passou em `target/e5-latest-reading-browser.log`, comprovando origem e persistência após recarga. Um mock da consulta de histórico precisou distinguir a nova rota; sua correção passou em `target/e5-latest-reading-history-fixed.log`.

E5 permanece aberta, com 49 IDs concluídos e 101 abertos. Próximo recorte: aplicabilidade por modelo e snapshot da revisão, conforme decisão aceita do usuário; depois os demais aceites E5, E6 e E7. INT054 conserva a validação conjunta do fluxo de medidores antes do encerramento.


## 16/12/2026 — retomada E5, decisão para corrigir leitura selada

Retomada do commit 25599b9. O teste pendente reproduziu 200 indevido em lugar de 403, em target/e5-manager-reading-red.log. `PreparationService` agora compara medidores e instante com a preparação herdada da origem e exige gestor e motivo quando há alteração. A V29 acrescenta motivo ao comando preservado e protege a escrita SQL. Replay compara também motivo e ator antes de recuperar o recibo. O conteúdo retornado inclui a decisão. A interface permite informar o motivo e recupera seu valor salvo.

Validação inicial aprovou 60 testes Surefire e 8 integrações de preparação com PostgreSQL em target/e5-manager-reading-green.log. A execução posterior com prova de escrita direta também aprovou as 8 integrações em target/e5-manager-reading-browser.log. A primeira prova de navegador falhou ao localizar o campo após recarga. O seletor e o rótulo acessível foram ajustados e a reexecução está em target/e5-manager-reading-browser-verified.log. Tipagem, build e arquitetura passaram, com 344 arquivos fiscalizados. Suíte web completa aprovada com 427 testes em 87 arquivos em target/e5-manager-all-web.log. A regressão completa de backend está em target/e5-manager-backend-all.log. Resultado final: regressão completa do backend aprovada com 60 testes Surefire e 81 integrações Failsafe, zero falhas/erros/skips, BUILD SUCCESS em target/e5-manager-backend-all.log. O navegador completo passou com Spring/PostgreSQL/Chromium em target/e5-manager-reading-browser-complete.log, 1 cenário sem falhas/erros/skips. Além do seletor, o roteiro precisou devolver a sessão gestora à agenda depois da nova ação. O cenário aprovado confirma recusa ao técnico, decisão do gestor, motivo após recarga, leitura original preservada e a jornada posterior de confirmação/PDF.

E5 permanece aberta. A matriz conserva 49 IDs concluídos e 101 abertos. Próximos aceites incluem aplicabilidade por modelo, projeção da última leitura e as demais tarefas da execução. E6–E7 seguem após o gate completo da E5.

## 16/12/2026 — pausa solicitada durante a E5

**Retomar na E5, decisão de gestor para corrigir leitura selada.** E1–E4 conservam seus gates aprovados. A E4 está no commit `5ec126b`. Os incrementos validados da E5 estão no commit `2aef5c1`, e a regra com teste pendente está no WIP `9b1c578`. A matriz permanece em **49 IDs concluídos e 101 abertos**. Nenhum ID adicional é encerrado nesta pausa. E5 continua parcial e E6–E7 aguardam seu gate.

### Incrementos implementados e validados

- Busca de ordens no servidor por `q`, combinada com equipamento, situação e período antes da contagem e paginação. `sort=oldest/latest` preserva ordenação determinística por abertura e UUID. A projeção inclui número da revisão corrente. A lista web reproduz busca, equipamento, período e ordenação pela URL, consultando todas as páginas do recorte. O teste HTTP com 105 ordens reproduziu total 105 em vez de 1 antes da correção em `target/e5-order-query-red.log`. Depois passaram 60 testes Surefire e 35 integrações `ServiceOrderApiIT`, zero falhas/erros/skips, `BUILD SUCCESS` em `target/e5-order-query-green.log`.
- Preparação rejeitada com 400/422 permite corrigir campos e gerar um novo UUID na mesma versão. A regressão reproduziu o campo travado em `target/e5-preparation-red.log`. Falha de transporte conserva identidade e conteúdo do comando para recuperar ACK. Os 58 testes de execução passaram em `target/e5-preparation-green.log`.
- Teste de URL reproduziu ausência de busca central em `target/e5-order-filters-web-red.log`. Tipagem e arquitetura passaram, com 344 arquivos fiscalizados. Regressão de registros e execução aprovou **87 testes em 18 arquivos** em `target/e5-order-web-green.log`.
- `mvnw.cmd -o --batch-mode -Dit.test=MvpBrowserE2E -De2e.node=<Node22> verify` aprovou 60 testes Surefire e 1 E2E, zero falhas/erros/skips, `BUILD SUCCESS` em `target/e5-order-preparation-browser.log`. Spring/PostgreSQL/Chromium comprovaram recusa de leitura regressiva, correção pela tela sem perder contexto, retry de ACK, mais de 100 ordens e busca pela URL de uma ordem ausente da primeira página, inclusive após recarga. O roteiro também percorreu a jornada anterior até documento/retificação.

A suíte completa de 424 testes web, build e lint em `target/e4-*` corresponde ao gate da E4. Na E5 foram executadas as seleções e o E2E acima. O gate completo de E5 ainda está pendente. Nenhuma migration foi criada ou alterada nesta fatia. Schema vigente V1–V28.

### Ponto exato para retomar

O usuário decidiu que **corrigir medidor após selagem exige decisão de um gestor**. Spec e contratos registram essa decisão. `InspectionPreparationIT.preservesInheritedPreparationAndRejectsDirectSqlMutation` foi ampliado para exigir recusa ao técnico, motivo do gestor, recuperação idempotente, conflito por motivo divergente e autoria/motivo consultáveis na preparação. **A implementação produtiva dessa decisão ainda não começou. O teste ampliado ainda não foi executado.** A chamada Maven foi interrompida antes de gerar `target/e5-manager-reading-red.log`, inexistente na conferência deste checkpoint. A suíte que selecionar esse teste pode falhar até implementar a regra. Esse teste está sendo preservado em commit marcado como trabalho em andamento.

Na retomada, executar primeiro `mvnw.cmd -o --batch-mode -Dit.test=InspectionPreparationIT#preservesInheritedPreparationAndRejectsDirectSqlMutation verify` com Java 25, confirmar a falha de negócio e só então implementar o contrato no núcleo e adaptadores. O teste espera `correctionReason` e a autoria da decisão no conteúdo retornado. A V23 preserva comandos e impõe sequência no PostgreSQL. Investigar a evolução por nova migration, sem alterar checksum aplicado, incluindo trilha/recibo, lock equipamento → ordem → revisão, autorização na frente histórica e preservação dos bytes/hash da origem. Completar UI da decisão e prova de navegador. Depois seguir aplicabilidade por modelo, projeção da última leitura e demais aceites E5 antes de E6 e E7.


## 16/12/2026 — gate da E4 aprovado

A programação por ocorrência parte de uma NC central. O formulário envia o UUID da NC, fixa o equipamento correspondente e preserva a origem após consulta e recarga. Agenda da home, calendário do gestor, quadro e agenda pessoal usam `schedule`. O quadro desfaz uma edição pelo comando central versionado. A agenda pessoal consulta por responsável e período de Recife, mostra duração e permite ver programações encerradas. A OS usa seu comando próprio de cancelamento com versão e motivo. A reserva iniciada preserva seu vínculo histórico e só pode ser cancelada após cancelar a OS. A E4 reutilizou as migrations V17 e V22 e os contratos existentes.

Os testes de regressão reproduziram a perda da origem, a ausência de seleção de período, a ausência da ação de cancelamento de OS e a falta de reversão no quadro. A seleção web aprovou 95 testes em 25 arquivos e a suíte completa aprovou 424 em 87 arquivos. Tipagem, formatação, build e arquitetura passaram, com 344 arquivos fiscalizados. Evidências em `target/e4-web-affected-final.log`, `target/e4-web-all.log` e `target/e4-build.log`.

`mvnw.cmd -o --batch-mode -Dit.test=SchedulingIntegrationIT,MvpBrowserE2E verify` aprovou 60 testes Surefire e os 15 testes de `SchedulingIntegrationIT` com PostgreSQL e Kafka. A execução conjunta falhou no navegador porque o roteiro tentou escolher uma versão já arquivada para uma nova reserva. A primeira tentativa de navegador também havia usado uma linha ambígua. Com a versão publicada vigente e o seletor da NC por UUID, o `MvpBrowserE2E` passou integralmente com Spring, PostgreSQL e Chromium. Foi comprovado o vínculo da mesma reserva nas três vistas, cancelamento bloqueado com OS ativa, cancelamento independente da OS e da reserva, preservação da NC, histórico e vínculo, e recarga da agenda técnica sem ação de execução na reserva cancelada. Logs em `target/e4-browser.log`, `target/e4-browser-and-api.log` e `target/e4-browser-confirmed.log`.

**49 IDs concluídos e 101 abertos.** INT036, INT040, INT042, INT043, UI006, UI031 e UI032 encerradas. Próxima entrega da Onda 1: E5. O usuário confirmou que a correção de medidor após selagem exige decisão de gestor. A regra está registrada na spec e sua implementação pertence à E5.

## 16/12/2026 — checkpoint de pausa no início da E4

E2 e E3 tiveram seus gates aprovados. A matriz registra **42 de 150 IDs concluídos**, com 108 abertos. INT026 segue até a liberação na E6. INT002 conserva os recortes de E5 e E6. As evidências e os comandos executados estão nas seções abaixo.

A E4 parou na leitura dos contratos e dos consumidores, antes de alterações ou testes novos dessa entrega. Retomar pelo formulário de programação. O backend já recebe `nonconformityId` e verifica o equipamento vinculado, mas `useAgendamentoCentral` ainda não envia esse UUID e `converterProgramacao` não o preserva na tela. Escrever a regressão para uma programação de ocorrência, integrar a seleção da NC autorizada e confirmar que o vínculo aparece após recarga no quadro, calendário e agenda pessoal. Depois validar período da agenda pessoal e os comandos distintos de cancelamento de programação e de OS iniciada. Registrar o gate antes de seguir E5 → E6 → E7.

## 16/12/2026 — E3 em validação

A V28 torna opcional a instrução do item e mantém o histórico sem instruções inventadas. A publicação valida seu tamanho, inclui conteúdo no fingerprint somente quando há instrução e mantém fingerprints antigos. Catálogo e execução consultam a versão preservada. A regressão de API reproduziu instrução ausente no catálogo e a regressão web reproduziu grupos fora de ordem; ambas passaram após a correção. A tela de preparação filtra a frota autorizada por UUID de fabricante, categoria e modelo. O teste de modelos homônimos passou depois de preservar os UUIDs.

Conforme o aceite de NA, as duas telas oferecem observação ou foto verificada. A regressão de interface reproduziu o textarea marcado como obrigatório e foi corrigida. A API continua recusando NA em item que proíbe essa condição. Evidências: 15 testes Surefire, incluindo arquitetura, e 9 Failsafe em `target/e3-affected-backend.log`; 21 testes web afetados em `target/e3-affected-web.log`; 7 testes de preparação e agenda em `target/e3-linked-filters-green.log`.

O primeiro E2E completo da E3 passou em `target/e3-browser-final.log`. Ele comprovou instruções distintas em versões antiga e nova, filtros por UUID, recusa de categoria incompatível, foto como única justificativa válida de NA e recarga da resposta.

Apliquei às novas publicações a exigência de observação em NC do aceite da seção 5 de `docs/mvp-consolidation/product-scope-adaptations.md`. Foto continua configurável por pergunta. A regressão de API reproduziu HTTP 200 em vez de 422 para nova versão com observação desativada (`target/e3-nc-publication-red.log`). A validação web também reproduziu a aceitação anterior (`target/e3-nc-publication-web-red.log`). A consulta e o replay de versões antigas conservam sua política de observação.

**Gate da E3 aprovado.** A suíte conjunta passou em 60 testes Surefire e 80 integrações Failsafe de backend. O único cenário reprovado nessa execução foi o navegador, pelo seletor de descrição já preenchida (`target/e3-gate-backend.log`). A correção do seletor passou no E2E completo, 1 cenário sem falhas, erros ou skips (`target/e3-gate-browser-rerun.log`). Frontend: 420 testes em 87 arquivos, build, lint e arquitetura com 344 arquivos aprovados (`target/e3-gate-{web,build,lint}.log`). INT033–INT035 e UI026 encerradas. INT002 conserva os recortes de E5 e E6. Total de 42 IDs concluídos e 108 abertos. Próxima entrega: E4.

## 16/12/2026 — retomada da E2: filtros, disponibilidade e operação

O `MvpBrowserE2E` passou com Spring, PostgreSQL e Chromium. O recorte de frota comprovou 105 equipamentos, busca central de um cadastro baixado na segunda página, totais do conjunto filtrado, filtro de modelo por UUID, remoção de chip, falha de transporte, retry e recarga. Corrigidos os dois problemas do roteiro de navegador: `Response.ok` do Fetch é propriedade e a ficha exige abrir a linha antes de consultar seu título. Evidência em `target/e2-filters-states-browser.log`.

V27 persiste disponibilidade e operação sem preencher o legado. O gestor declara um eixo por comando com motivo e versão. O histórico registra qual valor foi declarado, ator e instante. O navegador registrou os dois eixos e mostrou os valores após baixa, reativação, transferência e recarga. No PostgreSQL, o novo cenário HTTP começou com 404 e passou depois da implementação. A seleção `ServiceOrderApiIT#recordsIndependentFleetStatesWithVersionAndAudit,MvpAccessApiIT` aprovou 16 testes. A liberação continua na E6 conforme a decisão de escopo.

A inspeção avulsa oferece leitura por câmera quando o navegador disponibiliza `BarcodeDetector`, além da entrada por código e da seleção manual. Os caminhos consultam a mesma frota autorizada. Um código inválido limpa a seleção. O teste de componente confirma a seleção pelo valor lido e a liberação do vídeo, simulando o dispositivo. A execução de navegador já confirmou a busca de código real e a recusa de código inexistente pela entrada manual.

`./mvnw verify` aprovou 60 testes Surefire e 79 Failsafe, sem falhas, erros ou skips, incluindo aplicação da V27 e recusa de escrita SQL inválida. Frontend: 417 testes em 87 arquivos aprovados. Tipagem, build, formatação e arquitetura passaram, com 344 arquivos fiscalizados. Evidências em `target/e2-resume-backend-all.log`, `target/e2-resume-web-all.log`, `target/e2-resume-build.log` e `target/e2-resume-lint.log`.

**Gate da E2 aprovado em 16/12/2026.** O E2E final também confirmou uma segunda sessão consultando a mesma ficha, QR desconhecido limpando equipamento/checklist e escolha manual recuperando a versão publicada pelo UUID. Um cenário passou, sem falhas, erros ou skips em `target/e2-resume-browser-confirmed.log`. Total de 38 aceites concluídos e 112 abertos. INT026 segue parcial até a liberação da E6. Próxima entrega: E3.

## 15/12/2026 — checkpoint de pausa solicitado pelo usuário

**Ponto de retomada: E2, INT023/UI024, filtros e totais centrais da frota.** E1 conserva o gate de base aprovado. E2 ainda está aberta; E3–E12 não foram iniciadas nesta continuação. A matriz permanece em **28 IDs concluídos e 122 abertos**. O commit `84dab0d` encerrou apenas INT028 (administração mínima). Nenhum outro ID é encerrado neste checkpoint.

Incremento em andamento: a consulta de frota usa `GET /api/v1/catalog/equipment` com busca, situação, identificação, referências por UUID e paginação de 100 em 100; o resumo da tela acompanha o recorte. O filtro de modelo preserva UUID quando há nomes repetidos. Teste vermelho observou que a busca não enviava `q` ao servidor (`target/e2-filter-red.log`); outro observou que a opção de modelo não tinha UUID (`target/e2-filter-reference-red.log`). Depois da implementação, o módulo de cadastro aprovou **90 testes em 14 arquivos** (`target/e2-filters-web-module.log`), e a suíte frontend aprovou **415 testes em 87 arquivos** (`target/e2-filters-web-all.log`). A tipagem passou após a formatação. Esses testes de frontend usam transporte simulado e não fecham o aceite integrado.

**Gate de navegador pendente e atualmente falhando.** A primeira execução de `MvpBrowserE2E` com o novo `frontend/e2e/fleet-flow.mjs` falhou no próprio helper Node (`response.ok is not a function`, linha 11), antes de criar a frente de 105 equipamentos. O trecho anterior de agenda passou, mas a execução conjunta terminou `BUILD FAILURE` (`target/e2-filters-browser.log`, `target/e2e/node.log`). A causa é chamar `Response.ok` como função; corrigir para propriedade e reexecutar. Ainda não há prova integrada para >100 itens, totais filtrados, falha/retry ou recarga desta fatia. O teste E2E foi versionado como trabalho em andamento para preservar o ponto exato da pausa; não tratá-lo como aprovado.

Decisão recebida durante a pausa: disponibilidade (disponível/em manutenção) e operação (parado/operando) serão fatos independentes, alterados pelo gestor com motivo, versão e histórico; legado fica “não informado”. Liberação/bloqueio permanece decisão própria da E6. Registrar a decisão no contrato antes de escrever código de INT026. Nenhuma migration para esses eixos foi criada.

Próximos passos autorizados quando o usuário retomar: corrigir o helper E2E, comprovar a fatia com Spring/PostgreSQL/Chromium reais, revisar filtros/contagens e controles da tela, então seguir a E2 na ordem (INT019–INT027, UI023–UI025). Somente após o gate completo da E2 avançar a E3–E7. Java 25/Node 22 devem continuar no ambiente integrado; preservar migrations V1–V26 e evitar credenciais versionadas.

## 15/12/2026 — E2: administração mínima central (INT028)

Gestor prepara frentes, usuários com perfil declaratório e vínculos por UUID pela frota. Os contratos existentes de catálogo agora passam por AccessAdministrationService: autorização de gestor, escopo da frente e transação de cadastro/perfil/vínculo. Uma frente nova inclui seu gestor; replay de frente alheia não concede acesso. Reenvio idêntico recupera o cadastro; identidade com nome/perfil divergente conflita. O código da frente respeita os 40 caracteres do schema vigente. Nenhuma migration ou dependência adicionada.

A tela congela o comando enquanto aguarda ACK, permite reenvio, exibe o UUID confirmado e atualiza referências sem desmontar o painel. Perfis são declaratórios conforme ADR 005; a interface explicita essa condição. Fabricante/categoria/modelo permanecem no painel central de referências já existente.

TDD confirmou técnico recebendo 200 onde deveria receber 403 e replay falhando com 409; regressões web demonstraram painel, callback de atualização e UUID ausentes. O limite da frente reproduziu 409 antes da validação 422. Logs: target/e2-admin-red.log, e2-admin-web-red.log, e2-admin-refresh-red.log, e2-admin-id-red.log e e2-admin-code-red.log. Uma fixture de isolamento excedia a coluna de 40 caracteres e foi corrigida; esse erro de ambiente de teste não foi contado como vermelho de negócio.

Validação final observada: **60 testes Surefire e 78 integrações**, zero falhas/erros/skips, BUILD SUCCESS (target/e2-admin-backend-final.log); **413 testes web em 87 arquivos**, todos aprovados (target/e2-admin-web-final.log). Tipagem/build e formatação aprovados; arquitetura fiscalizou 342 arquivos. MvpBrowserE2E passou com Spring/PostgreSQL/Chromium reais: frente e usuário criados na tela, resposta perdida após commit, reenvio sem duplicar, UUID exibido e vínculo adicional verificado no diretório central, seguido do fluxo até PDF/retificação. Esse cenário passou em target/e2-admin-validated.log; a execução Maven conjunta falhou pela fixture citada, posteriormente corrigida e coberta pelo verify completo.

**INT028 concluída: 28 IDs concluídos e 122 abertos.** E2 permanece aberta para cobertura integral de filtros/totais, estados, comandos de situação e câmera QR. Retomar E2 antes de E3–E7.

## 15/12/2026 — E2: identificação opcional e concorrência de lotação

Decisão aceita aplicada: V26 acrescenta ano de fabricação e código interno opcionais, mantendo NULL no legado e sem alterar migrations anteriores. Código interno preserva caixa e não substitui série física; o intervalo técnico do ano é 1–9999. Escrita/detalhe usam identification.manufactureYear/internalCode, lista fornece os campos na raiz. Cadastro e detalhe apresentam ano, código interno e identificador QR; conflito também permite comparar os novos dados. Código QR usa o contrato existente da V14. Modelo alvo/aplicado e guia de entidade atualizados.

TDD HTTP reproduziu ausência de identification.manufactureYear apesar do 200. Teste web reproduziu campos ausentes; outro vermelho comprovou ausência do input QR. A implementação preserva os campos na API/PostgreSQL e no reenvio do cadastro. Uma tentativa verde HTTP falhou por fixture sem orders:read no GET da frota; corrigido o escopo do teste. A regressão antiga que contava campos ausentes foi adaptada à exibição dos novos campos.

Validação observada: 60 Surefire + 33 Failsafe (32 ServiceOrderApiIT e 1 MvpBrowserE2E) aprovados, zero falhas/erros/skips em target/e2-identification-verified.log. Verify completo após V26: 60 Surefire + **74 integrações**, zero falhas/erros/skips, BUILD SUCCESS (target/e2-year-backend-all.log). Navegador final com QR aprovou cadastro/recarga, ano/código preservados após transferência, localização técnica por QR e recusa de código inexistente, continuando agenda/execução/PDF/retificação (target/e2-year-qr-browser.log). Tipagem/build/formatação/arquitetura aprovados, 336 arquivos fiscalizados; módulo de cadastro com 86 testes aprovados em target/e2-year-qr-web.log. A suíte web anterior ao input QR aprovou 411 testes em 86 arquivos (target/e2-year-web-all.log); **suíte final com QR aprovada: 411 testes em 86 arquivos**, zero falhas/skips, target/e2-final-identity-web.log.

**INT024 concluída.** Caracterização adicional ServiceOrderApiIT.concurrentTransfersPreserveOneOpenAllocationAndHistoricalFront usa duas transações independentes e barreira determinística: 200/409, uma lotação aberta, uma transferência no histórico e OS na frente original; BUILD SUCCESS (target/e2-transfer-concurrency.log). A transferência por motivo e o histórico foram comprovados no navegador na fatia anterior. Matriz/detalhamento atualizados: **27 IDs concluídos e 123 abertos**.

E2 ainda não está encerrada: administração mínima, todos os estados operacionais, cobertura integral de filtros/paginação e leitura QR por câmera têm aceites residuais. INT020/UI023/UI025 permanecem parciais; INT027 tem localização manual real demonstrada, sem alegar câmera. Retomar pelos controles restantes de E2 antes de E3–E7; E8–E12 dependem da Onda 1 validada.


## 15/12/2026 — E2: histórico central no detalhe da frota

Retomado HEAD 29d4bb3, com E1 validada e E2 parcial. A decisão do usuário nesta continuação mantém placa/patrimônio/série/ano/código interno opcionais, patrimônio sem unicidade e série globalmente única conforme V14; código interno livre e separado da série física. A consolidação e a spec registram a decisão; ano/código interno ainda precisam de implementação.

INT024/UI025 avançaram com consulta de lotações autorizadas e auditoria no detalhe do equipamento. O adaptador usa os GET reais /catalog/equipment/{id}/allocations e /history. Apresenta IDs de frente/ator, intervalo, ação, motivo, versão e horário de Recife, com carregamento, ausência real, falha e retry. Ao trocar equipamento ou versão, cancela a consulta e descarta resultado anterior. Nenhuma migration foi alterada.

TDD reproduziu ausência da região de histórico antes da produção. Regressões comprovam consulta, falha/retry e resposta atrasada. Verificações: 84 testes de cadastro aprovados antes do último caso; os 3 casos de histórico passaram na seleção final; suíte web completa com **410 testes em 86 arquivos**, zero falhas/skips (target/e2-history-web-all.log). Tipagem/build/formatação/arquitetura passaram, 336 arquivos fiscalizados. A seleção Maven aprovou **31 ServiceOrderApiIT** com PostgreSQL/Kafka; o navegador dessa primeira execução falhou somente no seletor de texto isolado “Atual”. Corrigido o seletor para o intervalo “até Atual”, o MvpBrowserE2E completo passou com Spring/PostgreSQL/Chrome reais, 1 cenário, zero falhas/erros/skips, incluindo transferência ida/volta, consulta dos dois motivos, recarga, agenda, execução, confirmação, PDF e retificação (target/e2-history-browser-green.log). Backend sem alterações produtivas nesta fatia.

E2 continua aberta: demais campos/estados, administração mínima, filtros e concorrência completos e gate integral pendentes. Nenhum ID adicional encerrado; matriz permanece 26 concluídos/124 abertos. Próxima fatia: ano/código interno conforme decisão aceita, seguida dos demais aceites E2. E3–E12 aguardam o gate de E2.


## 15/12/2026 — pausa solicitada; ponto de retomada da Onda 1

O usuário adiou a execução e pediu commits locais, sem push. Branch: `feature/005-full-mvp-integration`. A ordem de retomada continua E2 → E3 → E4 → E5 → E6 → E7, com teste e evidência ao fim de cada entrega. **E1 teve seu gate de base aprovado; E2 está em execução parcial e ainda não passou pelo gate.** A matriz permanece em **26 IDs INT/UI concluídos e 124 abertos**; nenhum ID de E2 foi encerrado nesta pausa. UI003 continua transversal, com consumidores residuais nas entregas proprietárias, inclusive indicadores/histórico em E9.

### Último incremento implementado na E2

- `POST /api/v1/catalog/equipment/{id}/transfer` recebe `expectedVersion`, `workFrontId` e `reason` obrigatório (até 4000 caracteres). A mesma transação registra o motivo no histórico; replay com mesmo destino, base e motivo recupera o resultado, enquanto motivo diferente conflita. Formulário e adaptador web enviam o motivo e conservam destino/conteúdo se a confirmação falhar. Isso avança INT024 e UI025, sem encerrar os aceites de concorrência e histórico completos.
- Escritas de equipamento e criação de fabricante, categoria e modelo exigem papel de gestor no perfil MVP. O teste demonstrou antes da correção que técnico da própria frente conseguia cadastrar (HTTP 200 em vez de 403); agora recebe `MANAGER_REQUIRED` em cadastro, edição, transferência, baixa, reativação e referências. No perfil `mvp-no-auth`, o papel é declaratório conforme ADR 005: esta verificação não autentica o usuário.
- O E2E preparou uma frente isolada para transferência e percorreu na interface a ida/volta, depois continuou o fluxo original até a retificação. Esta prova de navegador é anterior ao último ajuste de papel; os 42 testes HTTP/PostgreSQL citados abaixo cobrem o ajuste.

### Evidências no ponto da pausa

| Verificação | Resultado observado |
| --- | --- |
| E1 — frontend completo | 406 testes em 84 arquivos, zero falhas/skips; build/tipagem e lint aprovados, 335 arquivos na regra arquitetural. `/tmp/flapa-e1-refresh-all-web.log`, `/tmp/flapa-e1-refresh-build.log`, `/tmp/flapa-e1-refresh-lint.log`. |
| E1 — navegador real | `MvpBrowserE2E` completo: 1 cenário aprovado, Spring/PostgreSQL/Chromium, zero falhas/erros/skips. `/tmp/flapa-e1-refresh-browser.log`. Cenário de contexto a 390 px também aprovado em `/tmp/flapa-e1-mobile-green.log`. |
| E2 — transferência na interface | `MvpBrowserE2E`: 1 cenário aprovado com transferência ida/volta e restante do fluxo, zero falhas/erros/skips. `/tmp/flapa-e2-transfer-browser.log`. |
| E2 — HTTP/PostgreSQL após regra de gestor | `MvpAccessApiIT` (11) + `ServiceOrderApiIT` (31): **42 testes aprovados**, zero falhas/erros/skips; `BUILD SUCCESS`. `/tmp/flapa-e2-role-green.log`. |
| E2 — frontend após última edição | Regressão de motivo: 1 teste aprovado em `/tmp/flapa-e2-pause-web.log`; build/tipagem e lint aprovados, arquitetura com 335 arquivos, em `/tmp/flapa-e2-pause-build.log` e `/tmp/flapa-e2-pause-lint.log`. A execução selecionou só o arquivo de transferência; não equivale à suíte web completa de E2. |

### Retomar exatamente daqui

1. Continuar **E2**, iniciando pelos demais INT019–INT028 e UI023–UI025: confrontar campos e contratos aplicados com `docs/mvp-consolidation/product-scope-adaptations.md`, `specs/equipment` e a tela; completar referências e cadastro sem inventar obrigatoriedade, formato de código interno ou nova política de unicidade. A V14 aplicada mantém série globalmente única. Preservar migrations aplicadas.
2. Completar filtro/paginação/contagem com mais de 50 equipamentos, histórico e concorrência de lotação, baixa/reativação, estados distintos, QR/manual e administração mínima de usuários/frentes. Registrar regressão vermelha de comportamento antes de cada alteração, validação central e evidência do navegador em cada fatia.
3. Reexecutar E2E após a regra de gestor e o gate completo da E2 (testes afetados, PostgreSQL, build/lint/web e browser), atualizar `tasks.md`, `tasks-detailed.md`, matriz e contratos só com aceites demonstrados. Depois avançar para E3–E7 na ordem. Nenhuma tarefa posterior foi iniciada nesta pausa.

## 14/12/2026 — gate da base E1 aprovado

A regressão real de atualização da agenda passou após preservar a lista durante consultas disparadas por ACK. A confirmação da decisão permanece visível quando a reserva cancelada sai da consulta. Mudança de filtros continua limpando o recorte anterior.

Verificação final: 406 testes frontend em 84 arquivos, sem falhas ou skips (/tmp/flapa-e1-refresh-all-web.log); tipagem/build aprovados (/tmp/flapa-e1-refresh-build.log); lint/arquitetura aprovados, 335 arquivos (/tmp/flapa-e1-refresh-lint.log). MvpBrowserE2E completo aprovado com Spring/PostgreSQL/Chromium, um cenário, zero falhas/erros/skips, incluindo cancelamento, execução, confirmação, PDF e retificação (/tmp/flapa-e1-refresh-browser.log). A execução anterior concorrente teve timeout no setup lazy de App; a reexecução sem concorrência com o navegador passou.

INT013, INT016 e UI002 estão concluídas. **26 aceites concluídos, 124 abertos.** A base comum de E1 está validada para os consumidores centrais existentes. UI003 é transversal conforme task-mapping.md: o protocolo de ACK e as consultas já integradas estão cobertos; a ligação dos consumidores residuais e sua conciliação seguem em cada entrega proprietária, incluindo indicadores/histórico em E9. O fechamento integral desse ID exige essas evidências e continua aberto.

## 14/12/2026 — UI003: atualização após ACK

TDD reproduziu observador sem notificação após POST e lista central sem nova consulta após comando confirmado. O transporte agora publica uma geração de gravações após resposta válida no contexto corrente, e as consultas de inspeções, agenda e planejamento a observam. Os 26 testes selecionados passaram (/tmp/flapa-e1-list-green.log). A edição do cadastro e as respostas do checklist permanecem nos seus fluxos próprios de salvamento/conciliação, preservando conteúdo enquanto as listas são consultadas.

A primeira regressão de navegador falhou ao navegar antes de confirmar a identidade técnica no shell. O harness passou a aguardar “Técnico MVP” no cabeçalho antes da navegação de recarga. A reexecução integrada está sendo acompanhada; seu resultado será registrado ao término.

## 14/12/2026 — INT013/INT016: contexto e tratamento de falhas

Concluídas INT013 e INT016. Estado atual da matriz: **25 aceites concluídos e 125 abertos**. UI003 continua transversal e E1 permanece aberta para seu fechamento.

A suíte frontend completa passou com 404 testes em 84 arquivos, sem falhas ou skips (/tmp/flapa-wave1-web-final.log). A execução anterior teve duas falhas: mensagem antiga de validação, ajustada ao novo contrato, e teste demonstrativo de confirmação da agenda sem VITE_DATA_MODE explícito. Esse teste agora declara seu modo demo. Build, tipagem e lint passaram, arquitetura com 333 arquivos.

A restauração ainda ocultava a causa do erro do servidor. AppContexto reproduziu o problema e SessaoProvider passou a preservar a mensagem, que o guard apresenta com retry. Seleção final de sessão/HTTP/rascunhos passou em 32 testes (/tmp/flapa-e1-restore-green.log). O E2E de contexto com Spring/PostgreSQL/Chromium aprovou nome/frente visíveis em 390 px, recarga, saída e troca de ator. Permanecem válidos os 10 cenários HTTP MvpAccessApiIT previamente executados nesta fatia.

O usuário orientou consultar docs/specs para E2 e concluir primeiro as INT da E1. A pergunta antecipada de E2 deixa de suspender o trabalho da E1; a investigação segue nos contratos existentes antes da implementação daquela entrega.

## 14/12/2026 — continuação E1 e investigação de regras da E2

tasks.md passa a conter as 12 entregas, seus IDs absorvidos e os aceites residuais, na ordem E1–E7 antes da Onda 2.

Rascunhos locais de checklist, revisão e campo usam namespace por ator/frente. Registros legados sem autoria conservam as chaves antigas e não são adotados implicitamente pelo contexto operacional. TDD reproduziu leitura do rascunho legado por outra pessoa antes da correção; o teste agora comprova troca de ator, troca de frente e retorno ao conteúdo original. A chave em lib/contexto-local.ts aplica a mesma regra aos três adaptadores e é configurada na mesma troca que cancela o transporte HTTP.

A mensagem do erro inclui as validações por campo para que os consumidores que exibem Error.message apresentem a causa da recusa. A regressão reproduziu a omissão de “frota: Campo obrigatório.”. O objeto fields continua disponível. A asserção anterior da mensagem foi atualizada para o contrato novo.

No Chromium, o teste em 390 px reproduziu nome oculto pelo CSS. A barra agora quebra linhas e mantém ator/frente visíveis. O cenário passou com Spring/PostgreSQL reais e sem overflow horizontal, incluindo recarga, saída e troca para o técnico. Log /tmp/flapa-e1-mobile-green.log, 1 teste aprovado, zero falhas/erros/skips. Build e lint passaram em /tmp/flapa-e1-scope-{build,lint}.log, arquitetura com 333 arquivos. Testes selecionados de rascunhos/HTTP/modelos passaram em 32 cenários e a seleção final de rascunhos/erros passou em 23.

A investigação encontrou uma ambiguidade de negócio ainda explícita na seção 4 de docs/mvp-consolidation/product-scope-adaptations.md (linha 66): obrigatoriedade dos campos, unicidade do patrimônio, abrangência da unicidade da série e formato do código interno. Foi solicitada decisão ao usuário antes de completar as validações/constraints da E2. V14 já aplica série única globalmente; esse comportamento precisa ser conciliado com a decisão pendente, preservando a migration aplicada. O escopo de atualização das consultas de E1 ainda possui aceites residuais no mapa UI003. Nenhum ID adicional foi declarado integralmente concluído.

## 14/12/2026 — E1: identidade operacional e cancelamento de contexto

A matriz e o detalhamento agora coincidem em **23 concluídas e 127 abertas**. A correção documental preserva evidências anteriores de INT032, INT041, INT051, INT056 e INT070. Das abertas, 64 estão parciais: UI002 e UI003 passam a registrar o progresso da E1.

O shell usa nome, perfil e frente vindos do diretório e a saudação usa o mesmo ator. A seleção exibe o erro tipado no retry do diretório. O cliente HTTP descarta também erros de uma frente anterior cujo corpo termina de chegar depois da troca. As regressões reproduziram saudação incorreta, timeout mascarado e resposta 409 obsoleta antes da correção.

| Verificação | Resultado observado |
| --- | --- |
| Testes web de sessão, shell e HTTP em Node 22.16 | 29 aprovados, incluindo a troca entre dois atores/frentes e o 409 obsoleto. Log local `/tmp/flapa-e1-web-final.log`. |
| Visão geral | 12 testes aprovados na seleção anterior. A seleção inicial concorrente estourou o tempo de testes da página e do setup de App. A reexecução serial em Node 22 aprovou os 12 testes da página e a nova regressão do shell. |
| Build, tipagem e lint do frontend | Aprovados, incluindo arquitetura de 332 arquivos. Logs `/tmp/flapa-e1-final-build.log` e `/tmp/flapa-e1-final-lint.log`. |
| MvpAccessApiIT | 10 cenários aprovados em Java 25/PostgreSQL, sem falhas ou skips. Log `/tmp/flapa-e1-access-postgres.log`. |
| MvpBrowserE2E com `FLAPA_E2E_SCOPE=contexto` | 1 cenário aprovado com Spring, PostgreSQL e Chromium reais, sem falhas ou skips. Seleção, saudação, frente, recarga, saída e troca para o técnico com rota inicial correta. Log `/tmp/flapa-e1-browser-final.log` e `target/e2e/node.log`. |
| Verificação Maven ampla em sandbox | A tentativa inicial parou no cache somente leitura. Com locks locais avançou até Surefire, onde o Mockito não conseguiu anexar o agente. Failsafe selecionado fora do sandbox abriu o PostgreSQL temporário e forneceu a evidência acima. |

E1 permanece aberta para isolamento dos rascunhos locais, consumo uniforme de falhas/validações, apresentação do contexto em telas estreitas e atualização de consultas consumidoras após cada comando. O [mapa UI003](contracts.md#atualização-das-consultas-após-comandos--ui003) registra a base e as lacunas. Essa execução valida o recorte de contexto e mantém E2–E12 na ordem registrada no planejamento.

## 14/12/2026 — checkpoint para commit: catálogo e publicação web

Implementado catálogo corporativo paginado por categoria/busca, conteúdo preservado e autoria de publicação. Técnico e gestor acessam `/checklists/catalogo`, criam grupos/perguntas/regras, preparam próximas versões e reenviam publicação após resposta perdida com UUID/conteúdo estáveis. Publicação rejeitada com 400/422 oferece correção explícita em novo comando sem apagar o formulário.

V24 conserva rascunhos privados e snapshots JSONB incompletos, separados das tabelas publicadas. Escrita por versão-base é serializada na raiz; replay recupera versão original e duas alterações concorrentes não sobrescrevem conteúdo. Publicação impede nova edição e snapshots são protegidos contra UPDATE/DELETE. V25 registra autoria/horário da publicação sem inventar dados históricos. ADR 007 e modelo aplicado atualizados: 45 tabelas e 82 FKs.

A interface salva/retoma rascunhos no servidor e compara conflito local/central antes da escolha explícita; não repete automaticamente com versão nova. Corrigido replay de criação da revisão após arquivamento do checklist: teste reproduziu 422 e passou após recuperar a revisão existente antes da elegibilidade atual. Identidades nulas de publicação reproduziram 500 e passaram a retornar 422.

Validação observada: 396 testes frontend em 79 arquivos, build e lint/arquitetura aprovados. Seleção Maven aprovada: 60 Surefire + 36 Failsafe, incluindo 5 ChecklistCatalogIT, 30 ServiceOrderApiIT e 1 MvpBrowserE2E. E2E comprovou rascunho após recarga, publicação por gestor/técnico, agenda, perguntas novas somente em nova execução, pergunta anterior arquivada, retificação e PDFs preservados. Capturas em 390/768/1440 sem overflow; revisadas visualmente. Logs locais target/p1-final-web-*, target/p1-catalog-final-e2e.log. Verify completo final em target/p1-commit-backend-all.log; registrar seu resultado após término, sem antecipar aprovação.

INT030–INT032 concluídas. Estado: 23 aceites detalhados concluídos e 127 abertos; três entregas principais concluídas. As demais features permanecem pendentes. Checkpoint solicitado para commitar/publicar a branch; sem alegação de conclusão integral ou deploy.

## 14/12/2026 — correção de recibo e retificação integrada comprovada

Regressão InspectionPreparationIT.recoversCommittedReceiptAfterCancellationAndKeepsItsReadings reexecutada antes da produção: 409 indevido em vez de 200. PreparationService agora recupera recibo imutável após autorização e lock do equipamento, antes do lock de revisão que recusa cancelamento. Novos comandos continuam recusados e leituras canceladas continuam na sequência. Suíte de preparação aprovada: 60 Surefire e 6 integrações, sem falhas/erros/skips (target/p0-receipt-green.log).

E2E reproduziu novamente falha getByLabel na observação da retificação. O mesmo textbox estava presente na árvore acessível. Seletor por papel textbox/nome acessível corrigido, sem alterar comportamento produtivo. Nova execução MvpBrowserE2E aprovou seleção/frota/agenda/execução, retificação por interface com resposta perdida e UUID preservado, edição, confirmação/PDF novo, download anterior com hash preservado, vínculo do atendimento, pergunta arquivada, NC existente única e recusa 403 para OS alheia. BUILD SUCCESS, 1 cenário, 51,29 s; total Maven 1:06 min. Log target/p0-browser-role.log e target/e2e/node.log.

INT072 e a segunda entrega de MVP05 concluídas. Estado: 20 aceites detalhados concluídos e 130 abertos; três entregas principais concluídas. UI028 continua aberta até todos os seus aceites. Sem homologação integral das demais features e sem commit/push nesta continuação.

Validação final desta fatia: verify completo com 60 Surefire e 63 integrações aprovados; frontend com 388 testes em 77 arquivos, build, formatação e arquitetura aprovados. Lint inicialmente identificou formatação pendente em App.test.tsx; aplicada apenas formatação e lint aprovado depois. Inventário regenerado com 500 controles/eventos e 87 fronteiras. O harness foi ajustado para HTTP do Node com Vite em middleware e porta efêmera real: nova execução usou 54547 e aprovou todo o E2E, incluindo retificação/NC/histórico, com fechamento explícito das conexões e Vite. BUILD SUCCESS, total 1:36 min (target/p0-browser-isolated.log). Logs completos em target/p0-all-backend.log, target/p0-web-tests.log e target/p0-lint-final.log. As demais features P1–P3 ainda não foram concluídas.

## 14/12/2026 — checkpoint solicitado: retificação web, histórico e validações pendentes

Atualização solicitada pelo usuário após a continuação da Feature 005. Branch
`feature/005-full-mvp-integration`, baseada no HEAD `06c7a8c`. As alterações desta
continuação permanecem locais, sem commit ou push. Este registro descreve o
estado atual; as aprovações da seção anterior pertencem ao incremento de
preparação/consulta de fotos, antes das alterações adicionais de retificação.

**Estado de aceite mantido: 19 concluídos e 131 abertos; duas entregas principais
concluídas de 27.** INT051 foi encerrada na etapa anterior deste mesmo trabalho.
INT053/INT054 continuam parciais. INT072/UI028 e a entrega principal de retificação
não foram encerradas: a validação integrada ainda não terminou.

### Funcionalidades implementadas desde o último pedido de continuidade

- Preparação central com local, operador, observação, horímetro, hodômetro e
  instante declarado; V23 preserva comando UUID, ator, versão-base, recebimento
  central, auditoria e recibo. Leituras exatas são mantidas como BigDecimal no
  backend e texto decimal no frontend/JSON de leitura, sem perda de precisão.
  Manifesto/PDF e herança da preparação na retificação foram integrados.
- Consulta de fotos em rascunho/revisão selada com ator, preview, abrir/salvar,
  validação de MIME/assinatura PNG/JPEG, cancelamento e revogação de URLs.
  Recarga e igualdade dos bytes baixados foram demonstradas no E2E anterior.
- Retificação pela interface com motivo obrigatório, UUID/origem estáveis,
  congelamento do comando após envio, retry e descarte/recarga explícitos em
  conflito. Os testes verificam foco no motivo e retorno ao botão ao cancelar.
- Histórico por UUID na URL, seleção somente entre revisões da OS autorizada,
  consulta histórica em somente leitura e retorno à revisão atual. A região de
  documentos permite consultar/emitir e baixar o PDF da revisão escolhida pelo
  contrato existente; limpa suas URLs e consultas ao desmontar.
- Retificação carrega as NCs da origem e preserva todas as identidades e
  classificações quando a resposta continua NC. A classificação existente fica
  protegida; a retificação não resolve a NC nem cria outra automaticamente.
  Isso passou nos testes frontend; a prova completa desse trecho no navegador
  continua pendente.
- O estado de conclusão/PDF é reiniciado ao mudar de revisão. Resultados tardios
  da revisão anterior são descartados, evitando apresentar seu documento como
  conclusão da nova revisão.
- A rota `/inspecoes/:inspecaoId/checklist` passou a admitir técnico e gestor.
  O E2E revelou que o guard antigo redirecionava o técnico para campo sem
  programação. A regressão de navegação reproduziu essa falha e passou após o
  ajuste. As telas administrativas continuam com seus guards; autorização de
  autoria/frente permanece no backend.
- O harness E2E passou a aguardar a conclusão da seleção operacional antes de
  navegar. Ganhou captura da sessão técnica em falha e usa Vite no mesmo
  processo Node, com fechamento explícito, evitando filho órfão após interrupção.
  Um Vite órfão da própria execução foi identificado e encerrado. A tentativa
  de usar porta zero ainda caiu no padrão 5173 desta versão do Vite; isolamento
  por porta efêmera efetiva continua pendente de ajuste.

A documentação de preparação inclui ADR 006, contrato HTTP, propriedade das
42 tabelas/78 FKs, página da entidade e guia de 165 fontes Java. O inventário
anterior desta continuação registrou 489 controles/eventos e 85 fronteiras;
precisa ser regenerado após fechar as adições posteriores de retificação.

### Evidência realmente observada

| Verificação | Resultado e alcance |
|---|---|
| Suíte completa do incremento preparação/fotos | 60 Surefire + 63 Failsafe, zero falhas/erros/skips; inclui 62 integrações e 1 E2E. `target/mvp-preparation-preview-backend-e2e.log` |
| Frontend completo antes da retificação adicional | 377 testes em 74 arquivos aprovados. `target/mvp-preparation-preview-full-web.log` |
| Build/lint do incremento preparação/fotos | Aprovados, arquitetura com 307 arquivos. Logs `target/mvp-preparation-preview-{build,lint}.log`; não constituem aprovação do conjunto posterior |
| Testes selecionados de checklist/retificação/histórico/foco | 56 testes em 13 arquivos aprovados. `target/mvp-rectification-final-selected.log` |
| Tipagem após implementar retificação/histórico | Aprovada. `target/mvp-rectification-final-typecheck.log` |
| Rotas por perfil após corrigir acesso do técnico | 10 testes aprovados. `target/mvp-technician-revision-route-green.log` |
| Última execução integrada | **BUILD FAILURE**: seis testes arquiteturais passaram; os dois cenários Failsafe selecionados falharam. `target/mvp-rectification-and-receipt-red.log` |

Os vermelhos de retificação/histórico demonstraram controles ausentes, geração de
novas identidades para NC existente, resultado do PDF anterior mantido na revisão
nova e falta de foco. As correções passaram nas suítes selecionadas. A regressão
de rota também foi confirmada antes da alteração de produção.

### Falhas abertas e ponto exato de retomada

1. **Recibo da preparação após cancelar a OS:** o novo cenário
   `InspectionPreparationIT.recoversCommittedReceiptAfterCancellationAndKeepsItsReadings`
   espera recuperar HTTP 200/versão original e recebeu **409**. O comando já está
   persistido, mas `PreparationService.record` bloqueia a revisão — e recusa OS
   cancelada — antes de procurar seu recibo. A correção de produção ainda não foi
   aplicada. Preservar revalidação de autorização e recusar novos comandos na OS
   cancelada ao ajustar a ordem da recuperação.
2. **E2E da retificação ainda falha na edição:** o fluxo criou a retificação após
   perda de resposta persistida, reenviou o mesmo corpo e abriu a revisão 2.
   Parou ao localizar `getByLabel('Observação (opcional)', {exact:true})` antes de
   editar. A captura e a árvore acessível mostram o textbox com o conteúdo
   herdado; confirmar o seletor pelo papel/nome acessível e reexecutar o cenário.
   A causa final dessa localização ainda não foi comprovada nem corrigida.
   Evidências: `target/e2e/node.log` e `target/e2e/scheduling-failure.png`.
3. Depois desses ajustes, concluir o E2E de edição/confirmação do novo PDF,
   consulta do documento anterior, pergunta de versão arquivada, conservação da
   NC existente e recusa 403 para inspeção alheia. Esses passos estão no script,
   mas não foram todos alcançados pela última execução.
4. Validar a porta efetivamente dinâmica do Vite, revisar os waits sem promises
   rejeitadas fora do fluxo e confirmar fechamento dos recursos. Depois rodar
   as verificações afetadas, suíte frontend completa, tipagem, lint/build e
   atualizar inventário, contratos e aceites conforme os resultados finais.

Não houve execução de CI remoto, deploy, restauração, offline durável ou
homologação integral do MVP. Logs/capturas/ferramentas em target e dependências
locais não integram versionamento. O checkpoint contém implementação em andamento
com regressões abertas; não deve ser apresentado como conjunto integralmente verde.

## 13/12/2026 — MVP03: preparação central, precisão e consulta de fotos

Continuação após leitura do progresso completo, planejamento MVP01–MVP09, matriz/detalhamento, AGENTS da raiz/frontend, regras e consolidações de negócio, ADRs, arquitetura/contextos e quatro diagramas de estudo. Branch inicial limpa, `feature/005-full-mvp-integration`, HEAD 06c7a8c. Trabalho novo ainda sem commit ou push.

INT051 concluída. Estado corrente da matriz: **19 aceites concluídos e 131 abertos; duas entregas principais concluídas de 27**. INT053/INT054 continuam parciais: o incremento implementa os dados/leituras declarados, sem fingir que configuração obrigatória por modelo, reset formal ou projeção global da última leitura estão completos.

Preparação agora registra local, operador, observação geral, horímetro, hodômetro e instante declarado no rascunho central. V23 preserva cada comando UUID, ator, versão-base e recebimento central. Incremento de revisão e auditoria são atômicos. Mesma identidade/conteúdo recupera o recibo original, inclusive após selagem; outra carga conflita. Retificação herda a preparação de origem até receber conteúdo próprio. Manifesto/PDF incluem o conteúdo existente, sem alterar hashes históricos nem fabricar leituras para legado. ADR 006 documenta snapshots e limites.

Horas são BigDecimal com duas casas e km inteiros não negativos. Borda de leitura e frontend usam decimais textuais: o navegador demonstrou round-trip exato de 9007199254740993 km. CHECKs PostgreSQL validam precisão sem typmod que arredonde silenciosamente. Horário declarado usa UTC no contrato e Recife na entrada; recebimento vem do relógio central. Não há teto operacional arbitrário além da capacidade numérica documentada.

TDD HTTP reproduziu 404 antes do contrato. Sequência valida antecessor/sucessor pelo evento declarado, com locks equipamento → ordem → revisão. A regressão adicional da própria OS reproduziu **200 em vez de 422**; a consulta/trigger passaram a incluir também o histórico da revisão corrente. Leituras de OS cancelada continuam preservadas. Cinco cenários de InspectionPreparationIT passaram, cobrindo autorização, replay, imutabilidade/SQL direto, retificação, precisão, chegada invertida e duas OSs concorrentes. InspectionPreparationTest cobre capacidade e comparação em Java puro. Uma falha inicial de compilação da fixture e outra de sockets do sandbox foram corrigidas antes de registrar o vermelho de negócio.

Na tela, preparação coordena a mesma versão de respostas/fotos, conserva o comando após começar envio e mantém campos diante de erro/conflito. Alteração pendente impede concluir. Reenvio após perda de resposta não adota versão posterior; recarga/descarte são explícitos. A aplicabilidade por modelo ainda não é inferida por categoria; os campos são declarados opcionais até completar essa política.

Consulta de imagem foi precedida por testes vermelhos pela ausência do controle. Agora rascunho e revisão selada recuperam bytes por ID com ator, verificam MIME/assinatura PNG/JPEG, mostram preview e oferecem abrir/salvar. Erro permite retry sem link fictício. Navegação/retirada da região abortam consulta e revogam URL; retorno tardio é descartado. O modo demo não apresenta download central. Quatro testes de interação verificam essas garantias, inclusive HTML anunciado como PNG.

Verificações finais observadas deste incremento:

- `./mvnw -o -Daether.syncContext.named.factory=noop '-Dit.test=*IT,MvpBrowserE2E' -De2e.node=<Node22> verify`: **60 Surefire e 63 Failsafe**, zero falhas/erros/skips, BUILD SUCCESS; inclui **62 integrações e 1 E2E** com Spring/PostgreSQL/Chromium, além de Kafka embarcado nos testes correspondentes. Log: `target/mvp-preparation-preview-backend-e2e.log`. Total Maven 2 min 23 s; E2E 49,95 s.
- E2E em duas sessões inclui perda da resposta após preparação persistida, replay idêntico, recarga, valores exatos e consulta de imagem selada com bytes/hash iguais ao PNG aceito. O cenário também preserva as verificações anteriores de agenda, NC, PDF e retificação pela API. Uma expectativa antiga de versão, anterior à nova gravação, foi atualizada; não foi tratada como falha produtiva. Retificação visual ainda é a próxima fatia.
- Frontend completo: **377 testes em 74 arquivos**, aprovados, `target/mvp-preparation-preview-full-web.log`. Tipagem/build e lint aprovados; fiscalização arquitetural de **307 arquivos** em `target/mvp-preparation-preview-lint.log`; build em `target/mvp-preparation-preview-build.log`.
- Modelo exportado/validado: **42 tabelas e 78 FKs**; guia com 165 fontes Java produtivos. Inventário de código regenerado: **489 controles/eventos e 85 fronteiras**. Esses números não equivalem a homologação integral das telas.

Permanecem abertas as capacidades residuais da matriz, incluindo retificação visual/documentos anteriores, aplicabilidade dos medidores, preparo avulso, correção/liberação, avisos, análises e offline durável. Não há declaração de MVP pronto. Logs/capturas/ferramentas em target permanecem locais e não integram versionamento.

## 13/12/2026 — estado consolidado para versionamento

Este registro acompanha o commit solicitado pelo usuário na branch `feature/005-full-mvp-integration`. O conjunto inclui o superprompt de integração, o planejamento em nove features/27 entregas, a matriz dos 150 aceites originais e a fatia integrada de início, retomada e conclusão da inspeção programada. Os registros seguintes preservam a evolução e as verificações de cada incremento; suas contagens históricas não substituem o estado atual.

Estado atual: **18 aceites concluídos e 132 abertos; duas entregas principais concluídas de 27**. INT041, INT056 e INT070 encerram os aceites de atendimento pela programação, conclusão com classificação de NC e confirmação/documento desta fatia. Nenhuma das nove features foi declarada integralmente concluída. A fonte corrente de rastreabilidade é [task-mapping.md](task-mapping.md); [tasks-detailed.md](tasks-detailed.md) conserva o histórico importado.

O backend mantém o vínculo imutável entre programação, OS e revisão pela V22, com início idempotente e proteção concorrente. A interface usa os dados centrais, preserva o comando após começar o envio, permite retomada explícita e emite/baixa o PDF antes de atender a programação. Domínio, aplicação, adaptadores, composição e apresentação permanecem separados conforme as orientações do repositório. O modelo de banco e o inventário de controles foram atualizados junto dos contratos.

Validação observada: suíte web com **370 testes em 72 arquivos**, cinco testes de conclusão reexecutados, typecheck, build e lint/arquitetura aprovados. O E2E com Spring/PostgreSQL/Chromium passou com resposta perdida após persistência do PDF, recuperação do mesmo documento, conferência do hash baixado e geração única de NC crítica. A verificação completa anterior do backend passou com 57 testes unitários/arquiteturais e 57 integrações; após o ajuste de cancelamento passaram sete testes de aplicação/arquitetura, 15 integrações de agenda e o cenário adicional de início concorrente. As referências aos logs locais estão nos registros abaixo; arquivos em target não fazem parte do versionamento.

Continuidade: seguir [tasks.md](tasks.md) e os aceites residuais da matriz, priorizando preparação completa da execução e medições de MVP03, cadastros/publicação de MVP01 e planejamento de MVP02. Retificação visual, correção/liberação, notificações, offline e indicadores permanecem abertos em suas features. Não tratar a conclusão da OS como liberação do equipamento. Este pedido autoriza o commit local de todas as alterações; nenhum push foi solicitado.

## 13/12/2026 — MVP03/MVP05: conclusão web, NC e documento

O formulário central passou a oferecer revisão e conclusão após respostas/arquivos salvos e requisitos locais resolvidos. O caso de uso de aplicação coordena as APIs existentes de selagem, confirmação do hash, conclusão, emissão de PDF e atendimento por programação. DTOs/conversões permanecem em infrastructure/api, transporte no adaptador, estado de interação no hook e controles no componente de conclusão. Não foi necessária nova migration para este incremento.

Itens NC recebem UUID estável, componente, tipo de defeito, criticidade explicitamente escolhida e descrição. Respostas ficam protegidas durante a revisão. O comando conserva versão-base/classificações após começar o envio. O usuário pode retomar após falha ou descartar explicitamente a classificação e recarregar a revisão. Falha de PDF após concluir a OS não repete a conclusão. Recarga de revisão selada permite continuar confirmação/documento sem reabrir respostas. O download verifica PDF, admite retry e limpa a URL ao sair.

TDD demonstrou ausência do botão de conclusão, ausência da ação de recarregar após conflito e criticidade inicial LOW indevida onde o teste exigia escolha vazia. Os cinco cenários em concluir-inspecao.test.tsx passaram cobrindo PDF temporariamente indisponível, resposta perdida da selagem com mesma classificação/UUID, retomada de revisão selada/atendimento efetivado, conflito com recarga explícita e classificação com criticidade escolhida. O download recusou HTML de proxy e conservou a ação de retry. A suíte web completa passou com **370 testes em 72 arquivos** (target/mvp-finish-web-suite.log). Typecheck, lint/arquitetura (295 arquivos) e build passaram nos logs target/mvp-finish-*.log.

MvpBrowserE2E com Spring/PostgreSQL/Chromium passou em um cenário, zero falhas/erros/skips (target/mvp-finish-nc-browser-verified.log). O técnico iniciou/retomou a OS, respondeu, confirmou e concluiu pela interface. A resposta do PDF foi perdida depois de sua persistência real; o retry recuperou o mesmo ID e o hash dos bytes baixados foi conciliado. Outra programação foi concluída pela tela com classificação CRITICAL, gerando uma NC OPEN com componente/tipo corretos e sem duplicação após recarga. A liberação do equipamento continua sendo decisão própria.

A verificação final repetiu os cinco testes da conclusão e o E2E completo, ambos aprovados. O log target/mvp-finish-browser-visual.log registra um teste sem falhas, erros ou skips e BUILD SUCCESS. As capturas de 390, 768 e 1440 px passaram sem rolagem horizontal; as capturas móvel e de tema escuro foram inspecionadas visualmente. Build e lint/arquitetura finais passaram em target/mvp-finish-build-verified.log e target/mvp-finish-lint-verified.log. git diff --check não encontrou erros de whitespace.

INT041, INT056 e INT070 foram concluídas, totalizando **18 aceites originais concluídos e 132 abertos**. Duas das 27 entregas principais estão concluídas: início/retomada/atendimento da programação e confirmação/emissão/download do documento. As nove features ainda possuem trabalho residual. Preparação completa, medições, edição de retificação, documentos empresariais complementares, liberação, avisos, indicadores e offline continuam nas entregas correspondentes. O arquivo tasks-detailed.md mantém o estado histórico importado, e task-mapping.md registra a situação corrente.

## 13/12/2026 — execução do superprompt e início pela programação

O planejamento principal foi consolidado em nove features MVP01–MVP09, com três entregas observáveis por feature e marcos A (operação online), B (continuidade em campo/avisos) e C (escopo completo). tasks-detailed.md conserva os 150 itens originais e task-mapping.md associa cada ID a uma feature, dependências, base existente e aceite residual. Foram preservados os 15 aceites concluídos e 135 abertos. A reorganização documental conserva o estado funcional do produto.

O diagnóstico encontrou a agenda central encaminhando programacaoId para uma página que carregava equipamentos/perguntas demonstrativos. O incremento de MVP02/MVP03 implementa POST schedule/{id}/start e GET /execution. A V22 preserva o vínculo de reserva, OS, revisão, checklist, ator e versão-base. O responsável inicia a tarefa, e criação/início da OS, revisão, vínculo, histórico e outbox compartilham a transação. O contrato público ScheduledOrders mantém a escrita da OS/revisão no módulo proprietário. Reenvio devolve a mesma execução e duas reservas recebem OSs distintas.

Após o início, cancelamento isolado/reprogramação da reserva são recusados, com indicação de tratar a OS. O banco protege o vínculo e os dados da programação iniciada. O atendimento exige a mesma OS vinculada. A página de campo em modo API consulta a programação, permite escolher checklist quando a reserva não o fixou e usa o formulário compartilhado com conteúdo central. Recarga retoma a mesma OS. Gestor pode acessar campo e executar uma programação da qual seja responsável. O fluxo demonstrativo permanece identificado por modo demo explícito.

TDD observado — SchedulingIntegrationIT falhou com 404 antes do endpoint e depois passou verificando ator, checklist inválido, preservação de IDs e isolamento entre reservas. A interface falhou por não mostrar FL-REAL e depois carregou a revisão central. A seleção de agenda/campo passou em 32 testes de 11 arquivos. Typecheck, lint/arquitetura (289 arquivos) e build passaram. O E2E com Spring/PostgreSQL/Chromium passou incluindo início pela tela, recarga e retomada, além dos cenários de evidência/PDF existentes. Respostas e finalização desse E2E ainda usam API, portanto os demais aceites de campo permanecem abertos.

Uma primeira regressão completa web teve 363 testes aprovados e dois timeouts de 5 segundos em PaginaHome.test.tsx durante a execução concorrente com verificações de infraestrutura. A revalidação passou com **365 testes em 71 arquivos** (target/mvp-web-final.log). A verificação completa do backend passou com **57 Surefire e 57 Failsafe**, zero falhas/erros/skips (target/mvp-backend-verify.log). Após o ajuste final de cancelamento, **sete testes de aplicação/arquitetura e 15 integrações da agenda** passaram (target/mvp-start-final-backend.log). O teste adicional de dois inícios simultâneos idênticos passou preservando uma única OS (target/mvp-start-concurrency.log).

O teste reproduziu 409 ao tentar encerrar a reserva depois de cancelar a OS. A regra agora permite o cancelamento da reserva após cancelar a OS e recusa sua restauração para nova execução, preservando a trilha. V22 foi aplicada em banco temporário deste incremento, com rollback e constraints verificados em PostgreSQL. Modelo aplicado reexportado com **41 tabelas e 76 FKs**, e inventário Java com 160 arquivos produtivos. Nenhum marco completo foi declarado homologado por este incremento. Medições, preparo completo, classificação e finalização web continuam nos aceites residuais de MVP03, e offline/avisos/análises mantêm seus próprios marcos.

## 13/12/2026 — consolidação para commit: evidências e verificação final

Atualização solicitada pelo usuário para registrar e commitar o trabalho executado
na branch `feature/005-full-mvp-integration`. Nesta continuação foram concluídas
**INT039, INT052 e INT074**. Estado acumulado conferido em tasks.md:
**15 tarefas concluídas e 135 abertas, de 150**. A Feature 005 continua em andamento.
As seções abaixo são históricas; suas contagens e observações sobre ausência de
commit correspondem ao momento de cada registro.

### Remoção e substituição de evidências — INT052

O teste HTTP reproduziu 404 antes do novo comando. POST
`/api/v1/service-orders/revisions/{revisionId}/evidence/{id}/remove` exige
`expectedVersion`, motivo e ator autorizado. V21 registra a retirada lógica em
`evidencia_removida`, incrementa a revisão e grava auditoria atomicamente, com
locks ordem → revisão. Não apaga bytes ou hash nem transforma dados antigos.
Revisão selada bloqueia a operação; conteúdo ativo, pendências, manifesto e cópia
de retificação excluem evidências retiradas. Content preserva removedEvidence
com ator, versão-base, motivo e horário central; download retirado retorna 404.

Reenvio com mesmo ator/base/motivo devolve `{revisionId,version}` original, inclusive
depois da selagem. A regressão demonstrou recibo variando de 4 para 6 quando a
resposta trazia a revisão corrente; o recibo agora é imutável e não incorpora
edições posteriores. Outro corpo conflita; o UUID retirado não pode ressuscitar no
upload. Nova foto exige outro UUID. PostgreSQL comprovou duas chamadas simultâneas
idênticas, uma auditoria, bytes preservados, impedimento de escrita SQL inválida e
imutabilidade da retirada. NA perde a justificativa quando sua única foto é retirada
e volta a impedir selagem até receber justificativa válida.

Na tela, motivo/confirmar/cancelar usam o comando central e preservam foto/conteúdo
até o ACK. Conflito mantém o motivo e a edição. Escritas de arquivo são coordenadas
com salvamento de respostas; alterações durante a requisição continuam pendentes.
A regressão de perda do ACK demonstrou envio indevido de respostas no retry; o
controle de alterações passou a preservar o mesmo comando/base no reenvio.
Metadados individuais evitam dividir nomes por vírgula. Input aceita PNG/JPEG e
limpa a seleção somente após sucesso, permitindo selecionar o mesmo arquivo de
novo. Foco retorna ao input após retirada confirmada, ou ao botão após cancelar.
O modo local continua demonstrativo; não foi entregue fila offline durável.

### Contexto e interface do checklist

O adaptador descartava a identificação central já disponível na OS; teste
reproduziu campos vazios. DTO/conversão em infrastructure/api agora apresentam
frota/equipamento, categoria e responsável, sem inferir executor pelo autor.
O navegador reproduziu texto branco em fundo branco na resposta selecionada;
removida a declaração de fundo que anulava a cor do estado. Capturas em
390/768/1440 px e tema escuro foram revisadas, sem rolagem horizontal no cenário.
Isso não encerra a homologação visual de todas as telas.

### Evidência integrada e verificações observadas

- Backend final: `./mvnw -o -Daether.syncContext.named.factory=noop verify`,
  **57 testes Surefire + 56 Failsafe**, zero falhas, erros ou skips, BUILD SUCCESS.
  Inclui arquitetura, PostgreSQL com V1–V21 e Kafka embarcado.
  Log local: `target/feature005-commit-verify.log`.
- Frontend final com Node 22.16.0: `npm run test:run`, **364 testes em 70 arquivos**
  aprovados; typecheck, lint e build aprovados. Fiscalização arquitetural:
  **284 arquivos**. Logs locais: `target/feature005-commit-web-tests.log`,
  `feature005-commit-typecheck.log`, `feature005-commit-lint.log` e
  `feature005-commit-build.log`, todos em target.
- E2E Spring/PostgreSQL/Chromium: **1 cenário aprovado**, zero falhas/erros/skips,
  21,15 s (Maven total 24,058 s), em `target/feature005-checklist-final-browser.log`.
  Duas sessões cobrem agenda/pedido/decisão/reprogramação. Checklist em modo API
  remove foto após resposta perdida com commit real, reenvia sem duplicar,
  recarrega e envia substituta pelo input; valida foco, identificação, contraste
  e bloqueio após selagem. Confirma PDF original/retificado com IDs e hashes
  distintos e preserva o PDF do atendimento. O preparo da OS/respostas e a
  finalização usam API; isso não comprova todas as etapas da tela de campo.
  Notificações estão desativadas nesse E2E; Kafka é verificado na suíte backend.
- Modelo aplicado reexportado do PostgreSQL e diagrama validado: **40 tabelas e
  71 FKs**. Guia de estrutura regenerado com 158 arquivos Java produtivos.
  Inventário automático: **459 controles/eventos, 282 arquivos alcançáveis e
  74 fronteiras**; inventário de código não equivale a homologação.

Contratos, spec, matriz de telas, runbook, documentação de arquitetura/propriedade
e modelos aplicados acompanham a implementação. Logs, capturas, dependências e
ferramentas em target/node_modules não entram no commit. A alteração preexistente
de permissão executável de `mvnw` é preservada fora deste commit. Nenhum push foi
solicitado ou executado.

Continuam abertas as demais tarefas, incluindo início pela programação (INT041),
jornada completa de execução/campo, NC/liberação, documentos/avisos, indicadores
web, fila offline durável e homologação operacional. INT072/UI037 e UI028 não foram
encerradas por evidência parcial. O alternador local/API ainda exige seleção
explícita no cenário de execução. Não há declaração de MVP pronto.

## 13/12/2026 — atendimento da agenda, PDF preservado e indicadores de execução

Leitura de progress/spec/plan/tasks/contratos, AGENTS da raiz e frontend, regras consolidadas,
ADRs, arquitetura/context-map e quatro diagramas de estudo. Branch preservada:
`feature/005-full-mvp-integration`; a alteração preexistente do modo de execução de
`mvnw` foi mantida. Não houve commit/push nem delegação.

TDD de atendimento: o contrato existente falhou com INTEGRITY_CONFLICT em vez de
SCHEDULE_REPORT_REQUIRED; a nova regressão reproduziu 200 para outro técnico onde
esperava 403. Agora a programação exige OS COMPLETED compatível com máquina,
frente, responsável e checklist escolhido, revisão corrente confirmada pelo executor
e PDF persistido. `RevisionReports` é contrato de Documentos consumido pela Agenda;
Execução retorna a revisão elegível pelo contrato `OrderScheduling`. Não há escrita
em tabelas de outro proprietário nos adaptadores Java.

V20 conserva o ID do PDF que fundamentou o atendimento. Não atribui documentos a
registros legados por backfill. Escrita SQL direta inválida e alteração de atendimento
histórico são recusadas. Replay e duas chamadas concorrentes idênticas preservam
versão, um histórico e um evento; outra reserva não pode reutilizar a OS. Retificação
posterior mantém o documento do atendimento original. DBML aplicado foi exportado
do PostgreSQL com as 20 migrations e diagrama validado (39 tabelas/69 FKs).

Agenda web consulta o PDF por Blob com ator, permite abrir/salvar e revoga a URL ao
sair. Os testes de interação falharam pela ausência do botão antes da produção;
depois, 25 testes da agenda passaram. Falha de download mantém ação disponível e
não fabrica link. A edição, o pedido e a decisão existentes ganharam prova no
navegador real, em contextos separados de gestor/técnico. O teste também revelou
403 CORS no POST de cadastro via proxy Vite: a configuração em string trocava Host.
`changeOrigin=false` preserva a mesma origem; a allowlist central não foi ampliada.

TDD dos indicadores: consulta por técnico retornou 200 em vez de 403; revisão
somente selada retornou uma concluída em vez de zero. `flapa-v2` conta a conclusão
central explícita, IN_PROGRESS como execução, atendimento FULFILLED e produtividade
pelo responsável da conclusão. Retificação mantém uma OS na população. A regressão
de NC passou a completar o ciclo de inspeção e confirmar a revisão corrente antes
de consultar essa população. Fórmulas e contrato foram atualizados; radar não mudou.

Verificação backend observada: `./mvnw -o -Daether.syncContext.named.factory=noop
verify` passou com **57 Surefire e 55 Failsafe**, zero falhas/erros/skips, incluindo
PostgreSQL e Kafka embarcados. Relatórios preservados em target/surefire-reports e
target/failsafe-reports. A opção de locks evita escrita no cache Maven somente-leitura
do sandbox; não altera o pom nem a configuração de CI.

Frontend em Node 22.16.0 local: suíte completa confirmada com **358 testes em 69
arquivos** (`target/feature005-final-web-tests.log`); build/tipagem aprovados e
lint/arquitetura aprovados com 281 arquivos. E2E de frota/agenda passou com Spring,
PostgreSQL e Chromium reais (1 cenário, 27,650 s): reserva, pedido/decisão,
reprogramação, sessões distintas, recarga e PDF com hash central. A execução de
inspeção nesse cenário foi preparada pela API, portanto não homologa o preenchimento
de campo. Confirmação final do E2E ampliado: BUILD SUCCESS em 23,814 s no Maven,
com retificação, PDF substituto de identidade/hash distintos, validação dos bytes
de ambos os documentos e conciliação de completedOrders/schedule.fulfilled.
Log preservado: `target/feature005-final-browser.log`; o cenário teve zero
falhas/erros/skips. Lint final preservado em `target/feature005-final-lint.log`.

INT039 e INT074 concluídas. Acumulado: **14 tarefas concluídas, 136 abertas**.
INT041 continua aberta para início da inspeção pela programação; INT072/UI037
continuam abertas para a jornada completa de documentos/retificação. Restam as demais
fatias documentadas: campo real, NC/liberação, documentos/avisos, indicadores web,
offline durável e homologação operacional. Não há declaração de MVP pronto.

## Reprogramação e disputas de agenda

O formulário de edição recupera os IDs salvos depois de carregar as opções, exige o motivo e envia os dados de execução. O comando HTTP mantém compatibilidade com clientes que enviam apenas responsável e intervalo. O histórico preserva os campos registrados a partir da V18. Eventos anteriores continuam consultáveis com snapshot nulo.

O teste HTTP reproduziu resposta 200 com o equipamento incorreto e o teste web reproduziu a seleção vazia do checklist. Com a alteração, os 21 testes web da agenda passaram. Os dez cenários de SchedulingIntegrationIT passaram em PostgreSQL, inclusive disputa do mesmo inspetor em equipamentos diferentes e duas edições da mesma versão. A regressão do quadro de equipe passou em oito cenários. INT037 e INT038 concluídas, totalizando 12 tarefas concluídas e 138 abertas nesta etapa.

## 13/12/2026 — ciclo de inspeção, contexto central e agenda

Complemento de organização e agenda: DTOs/conversões das novas consultas de agenda e inspeções ficam em infrastructure/api; os adaptadores mantêm transporte e paginação. Consulta da agenda e interação de cancelamento têm hooks próprios; componentes compõem os controles existentes. A linha com ação que exige confirmação respeita dismiss=false no SwipeRow. O teste reproduziu o estado collapsing indevido e passou com a linha preservada. O card operacional consulta somente a fonte central, mantém edição/motivo diante de 409 e aplica cancelamento/reversão após ACK. Exemplos continuam no modo demo explícito.

Reversão: SchedulingIntegrationIT.undoCancellationIsANewVersionedCommandAndStillChecksOverlap falhou com 404 antes do endpoint restore. Após implementação, os sete cenários de SchedulingIntegrationIT passaram sem skip em PostgreSQL (target/schedule-restore-green.log), incluindo replay e conflito com outra reserva. Teste web também confirma que desfazer mantém CANCELADA enquanto o ACK de restauração não chega (target/agenda-undo-ui.log). Regressão da agenda: 20 testes em oito arquivos aprovados (target/agenda-regression.log). Lint/arquitetura e build aprovados antes da última separação dos adaptadores (target/clean-code-lint.log e target/clean-code-build.log). Reprogramação completa dos campos do formulário, decisão do pedido no card e atendimento por PDF permanecem pendentes; INT036–INT043 continuam abertas.

O usuário autorizou execução de todas as tarefas restantes e aceitou as propostas das seções 4, 5 e 7–12 da consolidação de negócio. Confirmou também que gestor pode executar e verificar correções; permanece a independência de outra pessoa para verificar a própria intervenção. Identificadores seguem a consolidação existente, sem impor novas obrigatoriedades por omissão. O usuário reiterou código limpo, Clean Architecture, segregação de responsabilidades, organização e indentação; pediu evitar refatoração geral. Ajustes de organização ficaram nas adições desta implementação: dados/contratos nas pastas existentes, conversões JSON em infrastructure/api, transporte nos adaptadores e composição com imports no início.

TDD de execução: teste HTTP falhou com 404 no início. V15 acrescenta início/responsável/conclusão sem inferir fatos legados de selagem. Domínio controla início/conclusão/cancelamento; aplicação verifica revisão corrente selada e confirmada e grava auditoria/outbox na transação. Projeção de contexto de OS falhou pela ausência de context.fleetNumber; consulta agora retorna identificação, responsável, checklist/revisão corrente e progresso sem N+1 HTTP. A listagem web consulta páginas centrais, distingue EM_ABERTO/EM_ANDAMENTO e não une exemplos à operação.

TDD de NC: HTTP falhou por equipmentId ausente; projeção agora inclui origem, identificação, ação e histórico. Fonte web falhou por usar coleção local em vez da NC central. Tratamento web usa atribuição, submissão e decisão sobre ciclo/versão; teste da interface demonstrou envio do ciclo corrente e preservação da edição diante de 409. Fotos de correção, reabertura/liberação e demais aceites continuam nas tarefas abertas.

Agenda: SchedulingIntegrationIT reproduziu sobreposição de técnico aceita indevidamente (200 em vez de 409), reprogramação e pedido de cancelamento ausentes (404). V16 adiciona exclusão PostgreSQL por responsável, histórico imutável e pedido/decisão, sem apagar reservas antigas. V17 preserva versão de checklist, operador e origem NC da programação. Testes comprovam intervalos contíguos, replay, solicitação que mantém RESERVED, decisão do gestor e proibição de cancelamento direto pelo técnico. A agenda pessoal web passa a consultar responsável por UUID, com cancelamento de consulta obsoleta. Formulários e demais superfícies de agenda ainda estão em integração; não foram encerradas INT036–INT043.

Isolamento: teste reproduziu contagem 2 em vez de 1 entre técnicos da mesma frente; filtro de propriedade agora precede contagem/paginação e detalhe. Testes de imagem e PDF reproduziram 200 indevido e passaram após revalidação de proprietário; DocumentSource fornece proprietário por contrato público. Perfil JWT mantém comportamento anterior; restrições declarativas novas pertencem ao modo MVP.

Verificações observadas: verify completo antes de V16/V17 passou com 57 Surefire e 42 Failsafe. Após V17/isolamento, SchedulingIntegrationIT passou em seis cenários. Após organização, execução selecionada com 16 Surefire e seis integrações passou (target/organization-backend.log); frontend teve 101 testes aprovados em 19 arquivos, typecheck e lint/arquitetura aprovados (target/organization-*.log). Uma execução completa anterior do frontend teve quatro falhas de carregamento lazy em App.test.tsx; os testes de navegação passaram isolados e após pré-carregamento dos chunks no setup da suíte selecionada. A suíte completa precisa ser confirmada ao fechar a próxima fatia.

Inventário automático alcançável: frontend/scripts/inventory-screens.mjs registra 434 templates de controles/eventos e 72 fronteiras em control-inventory.md. É inventário de código, não evidência de homologação. INT001/UI001 continuam abertos para a matriz campo→contrato→fonte→evidência. INT003 e INT029 concluídas; 10 tarefas concluídas e 140 abertas. Sem commit/push ou declaração de entrega integral.

## 12/12/2026 — dependências e regressões de transporte (INT016)

Continuação na branch feature/005-full-mvp-integration após leitura das tarefas, contratos, progresso e ADR 005. Java 25 e Maven Wrapper conferidos; dependências Maven resolvidas pelo verify. Instalado Node 22.16.0 em target/tooling, sem alterar o Node global, e dependências frontend pelo lockfile com npm ci (237 pacotes). O npm inicial usou Node 20 e avisou da engine; testes e verificações seguintes usam o executável Node 22 explicitamente.

Três regressões falharam antes da alteração produtiva: download de HTML com HTTP 200 era aceito como Blob; lista com JSON inválido expunha SyntaxError; paginação ausente expunha Error sem código operacional. Após correção, os 19 testes de api.test.ts passaram. Acrescentada caracterização de cancelamento durante leitura do corpo: seleção final com 20 testes aprovada. Downloads HTML/XHTML declarados são recusados e falhas de contrato paginado retornam ErroApi/INVALID_RESPONSE com status original. Sem retry de escrita ou totais fabricados.

A primeira suíte completa encontrou 340 aprovações e uma falha de desmontagem em App.test.tsx: matchMedia era removido antes dos efeitos dos gráficos encerrarem. O teste agora desmonta a árvore antes de restaurar globals. Uma execução intermediária ainda usou o módulo de transporte carregado antes do ajuste de cancelamento; a confirmação final foi iniciada após estabilizar os arquivos, sem alterações durante a execução.

Maven registrou BUILD SUCCESS: 56 testes Surefire e 40 Failsafe, sem falhas, erros ou ignorados, com PostgreSQL/Kafka embarcados. Typecheck, build Vite e lint passaram; arquitetura frontend aprovou 260 arquivos. Logs locais em target/integration-baseline.log e target/frontend-integration-*.log. A suíte frontend completa tem seu resultado registrado abaixo após conclusão. Nenhuma homologação de navegador foi executada nesta continuação. INT016 permanece aberta para consumo uniforme nas telas; não foram encerradas tarefas por esta correção parcial.

Confirmação final: Vitest informou 342 testes aprovados em 61 arquivos (target/frontend-integration-tests-confirmed.log). Typecheck/build e lint finais aprovados (target/frontend-integration-build-final.log e target/frontend-integration-lint-final.log). O PowerShell atribuiu saída 1 aos processos redirecionados de Maven/Vitest por mensagens em stderr; os relatórios Maven e Vitest acima registram sucesso e não há testes falhos/ignorados. Não confundir esse código do invólucro com falha de comportamento.

## 11/12/2026 — identidade operacional HTTP

Implementada a primeira parte da infraestrutura do modo `mvp-no-auth`: cadeia de segurança separada, identidade HTTP independente de JWT nos controllers e resolução do cabeçalho `X-Actor-Id` para usuário ativo provisionado. O perfil autenticado continua extraindo o subject do JWT validado e não usa esse cabeçalho.

A consulta de identidade declarada pertence ao adaptador de persistência de acesso e implementa uma porta do mecanismo HTTP. Essa porta existe para evitar dependência do módulo platform nos internals de access e manter o grafo acíclico. Nenhum JWT sintético é criado.

Primeira regressão executada com PostgreSQL embarcado: três falhas observáveis por 401 indevido, nos cenários de usuário válido, ausência de usuário e usuário inativo. Após implementação, os três passaram. A suíte de contratos detectou identidade interna exposta pelo OpenAPI como query parameter; a borda foi corrigida para ocultar esse parâmetro interno. Foram acrescentados cenários de cabeçalho inválido e distinção de frentes entre dois atores, sem configuração de issuer/JWK no teste MVP.

Execução completa de `mvnw.cmd -o verify` em Java 25: BUILD SUCCESS; 54 testes Surefire e 31 testes Failsafe, sem falhas, erros ou ignorados. Inclui cinco cenários MVP, migrations no PostgreSQL e 24 cenários da API existente com Kafka embarcado. Log local: `target/mvp-verify.log`. INT009–INT011 concluídas nesta fatia; INT018 permanece pendente da regressão específica de cabeçalho declarado no perfil autenticado.

## 11/12/2026 — diretório, bootstrap e seleção web

INT012 e INT018 concluídas. Disponível `GET /api/v1/mvp/directory`, sem dependência de ator previamente selecionado. A migration V13 registra perfil operacional sem alterar o formato da tabela usuario usado pelos cadastros anteriores. O bootstrap opt-in cria somente dois usuários e uma frente, com vínculos e perfis; a execução repetida é testada e não sobrescreve dados existentes.

O frontend tem seleção operacional sem senha, consulta de frentes vinculadas, restauração revalidada no servidor e envio do ator no cliente HTTP. O modo demo exige `VITE_DATA_MODE=demo`; o padrão é operacional. A correção do health check foi precedida por teste reproduzindo incompatibilidade de corpo. Proxy padrão alterado para porta 8080 e configuração por ambiente documentada em [runbook.md](runbook.md). Cookie/CSRF herdados foram retirados do transporte stateless.

Swagger no perfil MVP descreve X-Actor-Id e não anuncia Bearer. No perfil autenticado, teste explícito comprova que o cabeçalho não substitui o principal e não permite acesso anônimo.

Verificação backend final: `mvnw.cmd -o verify`, BUILD SUCCESS, 54 testes Surefire e 35 Failsafe, sem falhas, erros ou ignorados; PostgreSQL e Kafka embarcados. Frontend: build aprovado com Node 22, lint/formatação/arquitetura aprovados. Suíte frontend final: 315 testes aprovados em 57 arquivos, incluindo seleção operacional, recuperação de erro e validação de usuário/frente. Logs locais: target/mvp-final-tests.log, target/mvp-final-build.log e target/mvp-final-lint.log.

As tarefas INT013/INT014/INT017 receberam implementação parcial e permanecem abertas até completar os seus aceites. Ainda faltam invalidação ampla de contexto, suporte binário/paginação e integração das demais telas. Não há homologação do produto inteiro. Esta entrega não representa execução completa das 150 tarefas; o inventário detalhado e o restante das fatias permanecem pendentes.

## 11/12/2026 — concorrência de contexto, transporte e identificadores de frota

Concluída INT015. O cliente suporta JSON, 204, multipart, Blob, metadados de paginação do Spring e AbortSignal. Ao trocar ator ou frente, requisições pendentes são canceladas; respostas atrasadas são descartadas mesmo se o transporte ignorar cancelamento. Metadados ausentes/inválidos não viram total fabricado.

Regressões reproduziram restauração de sessão após saída e reaplicação do ator por consulta atrasada. Provider e caso de uso usam geração da operação para descartar resultados substituídos. A árvore de telas reinicia ao trocar identidade/frente; os rascunhos persistidos não são apagados. A segregação de todos os rascunhos offline e a integração das fontes das telas continuam pendentes; por isso INT013 permanece aberta.

Implementada parte backend de INT020/INT025: EquipmentIdentification, migration V14 com patrimônio/placa/série/QR, gravação/leitura e edição com preservação dos valores quando omitidos. Índices de placa/série/QR incluem equipamentos baixados. Sem backfill fictício. Criado comando POST catalog/equipment/{id}/reactivate com versão, motivo, histórico e replay idempotente. Falhas anteriores reproduzidas: 404 na reativação e identificadores ausentes no detalhe. Ainda falta integrar esses recursos ao cadastro web e completar seus aceites; essas tarefas permanecem abertas.

Validação final backend: BUILD SUCCESS, 54 Surefire + 37 Failsafe, sem falhas/erros/ignorados; PostgreSQL e Kafka embarcados. Frontend: 323 testes em 58 arquivos aprovados, build e lint aprovados. Logs locais: target/equipment-identification-final.log, target/context-final-tests.log, target/context-transport-build.log, target/context-final-lint.log. O inventário inicial das superfícies está em [screen-coverage.md](screen-coverage.md), explicitamente parcial; UI001 não foi encerrada.

Estado acumulado: seis tarefas concluídas; 144 pendentes. Não houve commit/push e não há alegação de homologação completa do MVP.

## 11/12/2026 — continuação autorizada, contratos de execução e transporte

Fontes de decisão localizadas: docs/business-rules-questionnaire.md e docs/mvp-consolidation/{product-scope-adaptations,business-rules-presentation,database-infrastructure-deployment}. Regra definida de NA com observação e/ou foto aplicada ao núcleo Java e à consulta de requisitos web: foto verificada ou observação justificam; nome de arquivo isolado não é recebimento central. Vermelho confirmado em ChecklistCompletionTest e requisitos-na.test.ts antes da produção. Parte de INT002/INT033, sem encerrar demais decisões.

Corrigidos contratos HTTP de respostas e upload: POST answers com expectedVersion/responses e enum central; multipart por item com id/expectedVersion/file; versão retornada da revisão é encadeada. Evidência: evidencia-http.test.ts falhou em dois cenários no contrato antigo e passou após mudança. Falta reconciliação durável após perda de ACK e execução completa de campo, portanto INT048/INT050 permanecem abertas.

Retomada consulta histórico, revisão, conteúdo e pendências centrais; usa maior número de revisão independentemente da ordem do array. Metadados de checklist foram adicionados a content, inclusive para versão arquivada. ServiceOrderApiIT reproduziu ausência de $.checklist.id antes da mudança; após mudança, 28 cenários passaram. O adaptador não consulta elegibilidade atual para reconstruir versão histórica. Projeção de identificação/inspetor da execução ainda precisa ser ampliada: não há alegação de conclusão de INT034/INT044/INT049/UI028.

Transporte agora tipa falha de rede, resposta inválida e timeout de 30 segundos; mantém cancelamento por contexto e não repete escrita automaticamente. INT016 ainda exige consumo uniforme dos erros nas telas. TDD comprovado em api.test.ts, incluindo proxy com HTTP 200 e requisição sem resposta.

INT014 concluída por teste de navegador real com Node 22.16.0, Spring e PostgreSQL temporário: seleção, referências, criação, recarga, baixa e reativação aprovadas. Execução MvpBrowserE2E: BUILD SUCCESS, 1 cenário de navegador, 57.238 s. Isso não conclui INT102 nem a fatia de frota inteira.

INT017 concluída: CORS opt-in no perfil MVP por origem exata, preflight de multipart/ator, exposição de paginação e recusa de origem desconhecida. Dois cenários vermelhos confirmados antes da configuração; MvpAccessApiIT depois passou com 10 testes e BUILD SUCCESS. OpenAPI sem Bearer permanece coberto.

Verificações intermediárias observadas: Maven verify completo com 56 Surefire e 38 Failsafe sem falhas/erros/ignorados; frontend com 333 testes em 60 arquivos antes da última adição de NA/timeout; seleção final de transporte/execução/NA com 25 testes aprovados. Build frontend passou em Node 22. Os resultados finais após a última alteração devem ser lidos no registro subsequente. Logs locais target/feature005-* não são versionados.

Docker CLI disponível, mas daemon desktop-linux indisponível mesmo após tentativa de iniciar o aplicativo. Isso não impediu PostgreSQL/Kafka embarcados e navegador. Ambiente Compose, deploy e restauração continuam sem comprovação e não foram marcados como entregues.

Estado acumulado atual: 8 tarefas concluídas; 142 abertas. Trabalho parcial nas demais tarefas permanece aberto até todos os aceites. Sem commit/push.
