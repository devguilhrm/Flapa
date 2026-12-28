# Continuidade do FLAPA — E7 concluída em 27/12/2026

## Estado atual — E7 concluída

Este bloco e o topo de progress.md superam os checkpoints de pausa abaixo. **E1–E7 aprovadas; 90 IDs concluídos e 60 abertos.** Encerrados INT075–INT081, UI035–UI036 e UI038. Branch `feature/005-full-mvp-integration`, sem criação de outra branch. Relatório por ID: [e7-acceptance.md](e7-acceptance.md).

Gate final: 60 Surefire + 100 integrações, 489 testes web/99 arquivos, dois MvpBrowserE2E conjuntos com Spring/PostgreSQL/Kafka/Chromium reais, tipagem/build e lint/arquitetura (385 arquivos) aprovados. Logs target/e7-close-{backend,web,browser,build,lint}.log. A população dos E2Es ficou isolada por método; o roteiro anterior passou com suas assertivas preservadas.

A revisão final reproduziu e corrigiu uma falha: a preferência de autosalvamento desligada suspendia a persistência de respostas na cópia preparada. A cópia local agora sempre preserva edição; o rascunho comum mantém o controle da preferência. O E2E confirmou reinício sem rede, arquivos, fila, ACK perdido e sincronização com a opção desligada. Tema após recarga, restauração, atores distintos, polling e origem da programação também foram comprovados.

Próxima entrega autorizável é **E8 — documentos e acesso às revisões**, ainda não iniciada nesta conclusão. Ler tasks/spec/plan/contratos e o estado real do Git antes de retomá-la. Os blocos de pausa abaixo são históricos; não representam pendências atuais da E7. Preservar V1–V34, lock da raiz fora dos commits e ausência de push. Preview persistente não foi atualizado; gates usaram bancos/broker isolados. Commits finais por responsabilidade constam no git log e no topo de progress.md.

---

## Histórico de pausas da E7


## Checkpoint mais recente — segunda pausa em 27/12/2026

Este bloco supera o checkpoint inicial preservado abaixo. E7 permanece parcial; matriz 80/150 concluídos e 70 abertos. Branch correta `feature/005-full-mvp-integration`; nenhuma nova branch criada. Pedido atual: pausar, preservar checkpoint e commits locais sem push. Lock da raiz fora dos commits.

Ler primeiro a nova seção no topo de progress.md e tasks.md. Produção preservada: avisos de liberação/bloqueio, documento e conflito sync; validação da frente da decisão após transferência; retry Kafka síncrono; polling e isolamento de respostas/armazenamento; tratamento de falha parcial nas preferências. Matriz em e7-events.md; NotificationPipelineIT novo com seis cenários reais.

Passaram verify completo (60 unitários/arquiteturais + 99 integrações) e suíte web (486/99 arquivos). Tipagem/build intermediários passaram; faltam reexecuções finais e lint/arquitetura. Lint anterior falhou por formato, depois corrigido sem reexecução. E2E de notificações isolado passou antes dos últimos ajustes; roteiro atual registrou aprovação com polling real/programação/troca de ator/capturas/destaque de 4 px. **Execução conjunta final foi interrompida na pausa (exit 130), sem gate.**

Retomar pelos dois métodos de MvpBrowserE2E: o cenário novo contaminou uma contagem do roteiro anterior; resetBusinessFixtures foi adicionado ao banco temporário exclusivo do teste. A reexecução para comprovar o isolamento foi interrompida durante o roteiro operacional. Não alterar a assertiva anterior para aceitar uma população incorreta. Comando e logs em progress.md. Depois concluir checks frontend e conciliar IDs/relatório antes de fechar E7. Não iniciar E8. Preview persistente não foi atualizado; nenhuma migration foi alterada/criada nesta retomada.

---

## Checkpoint inicial (histórico)


Repositório /home/jmicael7/programacao/Flapa, branch feature/005-full-mvp-integration. Commits desta pausa: 47b2e80 (backend parcial) e 0b96d98 (frontend parcial); consultar git log para o commit documental final. E1–E6 aprovadas; E7 parcial e pausada a pedido do usuário. Matriz: 80/150 concluídos, 70 abertos. Não iniciar E8 enquanto E7 não tiver gate. Consultar primeiro tasks.md/progress.md e git status/log. Não fazer push; package-lock.json preexistente da raiz fica fora dos commits.

## Fontes para reconstruir o contexto

- AGENTS.md e frontend/AGENTS.md; frontend/DESIGN.md.
- docs/implementation-prompt.md: regras RB01–RB10, algoritmos A01–A05 e indicadores IND01–IND15.
- docs/mvp-integration-superprompt.md e docs/mvp-consolidation/product-scope-adaptations.md.
- docs/architecture.md, docs/context-map.md, docs/project-structure.md, docs/database/target-model.dbml e docs/api-guide.md.
- docs/adr/001-explicit-domain-models.md, 002-business-context-boundaries.md, 003-radar-frontend-formulas.md, 005-mvp-without-authentication.md, 006-inspection-preparation.md, 007-checklist-definition-drafts.md, 008-prepared-web-execution.md.
- specs/005-mvp-full-integration/{spec.md,plan.md,tasks.md,tasks-detailed.md,task-mapping.md,progress.md,contracts.md,screen-coverage.md,control-inventory.md,state-model.md,runbook.md,e5-acceptance.md,e6-acceptance.md}. O arquivo é task-mapping.md, no singular.

## Produto e arquitetura

FLAPA é um sistema de inspeção/manutenção de equipamentos: cadastros e lotação, checklist publicado, programação/ordem/revisão, respostas/fotos/medições, NC/ciclos/correção/verificação independente, liberação separada, confirmação/PDF/retificação, offline, notificações e indicadores.

Backend: Java 25, Spring Boot 4.2.0, Maven Wrapper, Spring JDBC/JdbcClient, PostgreSQL/Flyway, Kafka/Spring Kafka, OpenAPI/Springdoc e PDFBox. Monólito modular com Clean Architecture/DDD; domínio/aplicação sem frameworks e dependências Java entre módulos somente pelas APIs públicas. Entrada atual ManagementApplication. Módulos em src/main/java/com/asagitech/management: access, fleet, checklists, serviceorders, nonconformities, documents, notifications, synchronization, scheduling, analytics e platform. Cada módulo é dono da escrita. Consultas SQL transversais são exceções inventariadas no context-map.

Frontend: React 19, TypeScript 5.8, Vite 6, React Router 6, CSS/tokens existentes, Vitest/Testing Library e Playwright. Node 22; Node global desta máquina é 20.18.1. Capacidades em frontend/src/modules com domain/application/infrastructure/presentation; montagem em app/composicao; comunicação entre capacidades por api; lib só para mecanismos transversais. API e demonstração são modos distintos; não usar fixtures como operação real. Cópia offline preparada usa IndexedDB/fila/arquivos/recibos e preserva UUIDs após reinício/ACK perdido.

Aplicar TDD: regra/aceite, teste vermelho observável, produção mínima, testes afetados e gate com evidência. Não fechar tarefa por compilação ou teste pulado. Não refatorar capacidades encerradas sem regressão. Inglês no backend/código conforme convenções aplicáveis; mensagens/documentação em português. Não adicionar abstrações/dependências sem consumidor e regra reais.

## Ponto exato da E7

Implementados V34, preferências privadas/versionadas, caixa HTTP paginada/filtrada, contagens e leitura, resumo central; audiência de abertura/tratamento de NC e conclusão; metadados/fingerprint/replay da inbox. Frontend: /notificacoes, badge, filtros por URL, /programacoes/:id e configurações centrais por papel/contexto. Principais arquivos: notifications/application e adapters, NonconformityEvents, InspectionOutcome/JdbcInspectionOutcome, OrderService, JdbcEventOutbox; frontend modules/notificacoes/caixa, configuracoes/preferencias, app/composicao/notificacoes.ts e preferencias.ts.

Verificado: 6 integrações selecionadas em target/e7-owner-events-green.log; 23 testes web/3 arquivos em e7-ui-affected.log; tipagem/build/lint/arquitetura com 385 arquivos em e7-pause-{types,build,lint}.log. Não houve verify completo, suíte web completa ou E2E da E7. Alguns testes chamam NotificationListener diretamente; não comprovam percurso Kafka real.

Retomar: completar matriz fato→origem→destinatário→link→dedupe; revisar eventos residuais de liberação/bloqueio, documento e conflitos de sync; revisar compatibilidade legada (sem recipientIds só há fallback ServiceOrderOpened→ator atualmente); validar polling/lista, troca de ator, preferências com falha/conflito/quota e origem de programação. Provar broker indisponível, envio antes da marcação, rollback, ordem concorrente por agregado, commit antes do offset e replay DLT com identidade original. MvpBrowserE2E atual desabilita notificações: ampliar/adicionar prova real. Atualizar contratos/modelo/matriz e fechar só IDs integralmente aceitos.

V1–V33 preservadas. V34 foi aplicada também no preview persistente; preservar checksum e evoluir por nova migration.

## Ondas e acesso

Onda 1: E1 contexto/erros; E2 frota/estados/QR; E3 checklist; E4 agenda; E5 execução/offline antecipado; E6 correção/reinspeção/liberação; E7 notificações/configurações. E1–E6 aprovadas. E7 absorve INT075–INT081, UI035–UI036 e avisos de UI038; não concluídos.

Onda 2: E8 documentos/revisões; E9 Home/conclusões/históricos; E10 Radar; E11 continuidade offline restante; E12 homologação/operação. E7/E8 foram trocadas por prioridade do usuário. E5 não encerrou todo o offline da E11, nem a E6 encerrou avisos de UI038.

ADR005 adia autenticação com senha/OIDC produtivo. E1/INT012–013 já oferecem seleção de usuário/frente via diretório e X-Actor-Id; isso não comprova identidade. Backend JWT permanece separado. Login real não está atribuído a E1–E12; não inventar sua entrega.

Na pausa estavam ativos frontend http://127.0.0.1:5173/login e backend 127.0.0.1:8090 com Kafka embarcado e banco próprio target/mvp-preview-postgres. Selecionar Gestor MVP ou Técnico MVP, Frente MVP e Continuar. Bootstrap só cria diretório mínimo, não equipamentos de exemplo. Launchers/logs/banco em target são ignorados; conferir processos antes de reutilizar. Node temporário /tmp/flapa-e7-runtime/node_modules/.bin/node; Chromium /tmp/flapa-e7-browsers. Temporários podem desaparecer. O PostgreSQL instalado em 5432 não foi usado por falta de configuração/role; não alterar suas credenciais ou dados.

Comandos: MAVEN_OPTS=-Xmx256m ./mvnw -o -Daether.syncContext.named.factory=rwlock-local '-DargLine=-Xmx768m -Dspring.test.context.cache.maxSize=2' verify. Seleção: '-Dit.test=NotificationIntegrationIT' com test-compile failsafe:integration-test failsafe:verify. Frontend npm --prefix frontend run typecheck/test:run/build/lint, com Node22 no PATH. Rodar gates pesados sequencialmente e registrar resultados reais.
