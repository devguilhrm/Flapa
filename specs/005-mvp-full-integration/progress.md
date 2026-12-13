# Progresso de implementação — Feature 005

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
