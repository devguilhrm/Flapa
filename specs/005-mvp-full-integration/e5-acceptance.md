# Aceite da E5 — execução e continuidade preparada

Gate aprovado em 18/12/2026. Retomada do checkpoint b20428f, com correção final em 6277fc4. O usuário determinou antecipar o offline necessário à UI027 e pausar depois da E5, antes da E6.

## Comportamento comprovado

A execução usa OS/revisão centrais, identidade e frente selecionadas, início/conclusão com responsável e horário central, respostas versionadas, pendências por item e fotos com bytes verificáveis. Busca, filtros, ordenação e URL alcançam registros fora da primeira página. Abertura avulsa conserva o comando antes do HTTP; perda de ACK e recarga recuperam os mesmos IDs.

A cópia preparada conserva a mesma execução em IndexedDB. Edição, preparação, fotos e fila são gravadas atomicamente por ator/frente. O shell público pode abrir sem rede; sessão preparada e arquivos retornam após reiniciar o navegador. Envios usam sync/operations e contratos HTTP idempotentes existentes. Não há sucesso central antes do recibo. Quota, disputa entre abas e conflito preservam conteúdo; exportação inclui fotos/recibos e descarte exige decisão explícita sem sobrescrever o servidor.

## Rastreabilidade encerrada

| ID | Código/prova principal | Evidência integrada |
| --- | --- | --- |
| INT044 | JdbcOrderRepository.CONTEXT, ServiceOrderApiIT.inspectionListIncludesCentralEquipmentAndExecutionContext; projeção SQL única com revisão corrente e contexto | Lista/detalhe e links usados no scheduling-flow.mjs |
| INT045 | OrderService, ServiceOrderTest, ServiceOrderApiIT.startsInspectionOnceAndRequiresConfirmedRevisionBeforeCompletion | Início, confirmação e conclusão pelo fluxo gestor/técnico |
| INT046 | ServiceOrderApiIT.searchesTheCompleteScopedOrderPopulationBeforeCountingAndPaging; consulta-central.test.tsx | Mais de 100 OS, busca central, seleção pela URL e recarga |
| INT047 | InspectionPreparationIT.startsUnscheduledInspectionAtomicallyAndReplaysTheSameIdentities; iniciar-avulsa/iniciar-programada e persistência da abertura | Commit central seguido de ACK perdido, recarga e reenvio idêntico; uma revisão |
| INT048 | ServiceOrderApiIT.savesRevisionAnswersAndRejectsWrongChecklistItem; evidencia-http.test.ts | Resposta JSON canônica, versão encadeada e rollback de lote inválido; formulário real |
| INT049 | pendenciasDaExecucao, useExecucaoChecklist.test.tsx, requisitos-na.test.ts | Pendência única de NA impede concluir e desaparece com foto verificada |
| INT055 | InspecaoAvulsaPagina/InspecaoProgramadaPagina e execução compartilhada | QR manual, seleção, local/operador, leituras, respostas, fotos, classificação e confirmação |
| INT057 | useExecucaoChecklist, continuar.ts; testes de reconciliação/continuidade | Conflito real, rede indisponível, edição preservada, exportação e descarte explícito |
| INT058 | ServiceOrderApiIT, SchedulingIntegrationIT e roteiro de navegador | Gestor/técnico em sessões distintas, início visível, recarga, medições/fotos e conclusão central |
| UI027 | ContinuidadeChecklist, continuar.ts, IndexedDB, ADR 008 | Alternância local/servidor conserva OS/revisão/base e distingue cópia local, fila e ACK |
| UI033 | PreparacaoChecklist, FormularioChecklist, ConclusaoChecklist e fluxos de campo | Etapas funcionais pelo contrato real; conteúdo e bytes preservados após sair/retomar |
| INT092 | continuidade-indexeddb.ts e continuar.ts | Reinício de processo sem rede, fotos e operações preservadas; quota não confirma escrita |
| INT093 | Dispositivo por contexto, fila imutável, Web Locks, SyncService | UUID/corpo preservados no replay; backend rejeita corpo divergente; escopos separados |
| INT096 | ContinuidadeChecklist, exportação e resolução; continuidade.test.ts | Falha transitória, rejeição, conflito, recibos, exportação de bytes e descarte sem sobrescrita |

INT050/INT051/INT052/INT053/INT054/INT056 já estavam encerradas e foram preservadas pelas regressões. A matriz totaliza 66 IDs concluídos e 84 abertos.

UI029 permanece parcial para as abas/contagens de ocorrência e NC de INT059–INT060, pertencentes à E6. Seu recorte de OS, filtros, URL e descoberta central foi validado nesta entrega. INT002 conserva as decisões de liberação/reinspeção da E6. Não foram encerradas E6/E7.

INT091, INT094–INT095 e INT097–INT099 conservam trabalho da E11: preparação ampla de atribuições, criação/selagem/confirmação sem rede, cobertura de todos os comandos, atualização e retenção/limpeza. A preparação de revisão existente, replay de respostas/fotos e abertura do shell já têm evidências desta E5; isso não equivale a encerrar esses IDs integrais. APK e uso físico da câmera em aparelhos reais não foram homologados.

## Resultados observados

| Verificação | Resultado | Log local |
| --- | --- | --- |
| Seleção checklist/campo | 146 testes, 25 arquivos | target/e5-resume-affected-green.log |
| Web completa | 458 testes, 90 arquivos | target/e5-close-web.log |
| Tipagem e build | Aprovados | target/e5-close-build.log |
| Formatação e arquitetura | Aprovadas; 360 arquivos | target/e5-close-lint-confirmed.log |
| Backend completo | 60 Surefire + 85 Failsafe; PostgreSQL/Kafka reais embarcados | target/e5-close-backend.log |
| Navegador central + offline | 60 Surefire + 1 MvpBrowserE2E; Spring/PostgreSQL/Chromium | target/e5-close-browser-confirmed.log |

Sem falhas, erros ou skips nas execuções finais. O primeiro E2E desta retomada falhou por seletor ambíguo de NA; a reexecução corrigida está identificada acima. O lint inicial pediu formatação da fixture; o log confirmado registra a aprovação. Logs locais não são versionados.

Comandos executados, em PowerShell, com Java 25 e Node 22:

```powershell
# Frontend, a partir de frontend/
$env:Path='C:\Users\tarde.cetafaju\AppData\Local\npm-cache\_npx\af8f08e3a87330b4\node_modules\node\bin;'+$env:Path
node node_modules/vitest/vitest.mjs run --maxWorkers=2
npm run build
npm run lint

# Backend, a partir da raiz
$env:JAVA_HOME='C:\Program Files\Java\jdk-25.0.5.0.3'
.\mvnw.cmd -o --batch-mode verify
.\mvnw.cmd -o --batch-mode '-Dit.test=MvpBrowserE2E' '-De2e.node=C:\Users\tarde.cetafaju\AppData\Local\npm-cache\_npx\af8f08e3a87330b4\node_modules\node\bin\node.exe' verify
```

O navegador usa respostas reais do servidor. As rotas de teste que abortam uma resposta fazem isso depois de executar o pedido real, para provocar perda de ACK; não fornecem sucesso simulado. Falha de quota é injetada na fronteira IndexedDB. Essas provas não substituem homologação de deploy externo, atualização de cache ou Kafka no navegador; Kafka foi exercitado no verify de backend.

Nenhuma migration SQL, credencial ou dependência nova foi incluída no encerramento. V1–V30 foram preservadas. Próximo checkpoint: E6, somente após nova orientação do usuário.
