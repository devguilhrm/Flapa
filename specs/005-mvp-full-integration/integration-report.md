# Relatório da integração — Feature 005

## Estado atual — fechamento E7 em 27/12/2026

**E1–E7 aprovadas; 90 de 150 IDs concluídos e 60 abertos.** Notificações/configurações concluídas com caixa/leitura/polling/origem, preferências privadas e Kafka real sob falhas/replay. Gate: 60 unitários/arquiteturais + 100 integrações, 489 testes web, dois E2Es conjuntos, tipagem/build e lint/arquitetura aprovados. Relatório por ID e limites em [e7-acceptance.md](e7-acceptance.md); acompanhamento em tasks.md/progress.md. Próxima entrega E8, ainda não iniciada. Os checkpoints e diagnósticos abaixo são históricos e não substituem esse estado.

## Checkpoint de publicação de commits — 14/12/2026

Estado atual: **23 aceites concluídos e 127 abertos**. INT030–INT032 entregam catálogo corporativo, publicação web por técnico/gestor e rascunho central privado versionado. O incremento preserva grupos/regras, autoria e versões históricas, com resolução explícita de conflito e retry do mesmo comando. V24/V25 e ADR 007 documentam a persistência; modelo aplicado validado com 45 tabelas/82 FKs.

Validação: frontend com **396 testes em 79 arquivos**, build e lint/arquitetura aprovados; seleção Maven com **60 Surefire e 36 Failsafe**, incluindo catálogo/PostgreSQL, API e E2E real de rascunho/publicação/agenda/execução/retificação/PDF. Detalhes em progress.md e logs locais target/p1-*. A execução completa final está em target/p1-commit-backend-all.log e seu resultado é registrado ao terminar.

Este checkpoint foi solicitado para registrar todas as alterações e publicar os commits. As seções abaixo são históricas; a feature completa, CI remoto e deploy não são declarados prontos.

## Estado corrente — estabilização e retificação (14/12/2026)

Estado: **20 aceites concluídos e 130 abertos**, três entregas principais concluídas de 27. INT072 encerrada com retificação pela interface, UUID estável após resposta perdida, edição/confirmação/PDF novo e download do histórico com hash preservado. Atendimento conserva o documento original. O E2E também comprovou pergunta arquivada, conservação de NC única e recusa 403 para OS alheia.

Corrigida recuperação de recibo de preparação após cancelamento: autorização e comparação do comando precedem a validação de edição para comandos novos. A regressão reproduziu 409 antes da correção e passou depois. Novo comando na OS cancelada continua recusado, sem apagar leituras. `mvnw.cmd -o verify`: 60 Surefire e 63 Failsafe aprovados, sem falhas/erros/skips (`target/p0-all-backend.log`). Frontend: 388 testes em 77 arquivos, build e lint/arquitetura aprovados em Node 22 (`target/p0-web-tests.log`, `target/p0-web-build.log`, `target/p0-lint-final.log`).

O E2E com Spring/PostgreSQL/navegador reais passou em 51,29 segundos (`target/p0-browser-role.log`). Após ajustar o harness para servidor HTTP com Vite em middleware, nova execução usou porta efêmera 54547 e aprovou todo o fluxo, com BUILD SUCCESS e duração Maven de 1:36 min (`target/p0-browser-isolated.log`). O inventário foi regenerado: 500 controles/eventos e 87 fronteiras. MVP01–MVP09 continuam em execução; não há homologação integral ou publicação nesta continuação.

## Histórico — preparação e consulta de fotos (13/12/2026)

Branch `feature/005-full-mvp-integration`: **19 aceites concluídos e 131 abertos**, duas entregas principais concluídas de 27. INT051 encerrou consulta/download de foto central, inclusive em revisão selada. V23 acrescentou preparação com contexto, leituras decimais exatas, sequência temporal, recibo imutável e preservação em manifesto/retificação. INT053/INT054 permanecem parciais para configuração por modelo, correção formal e projeção global da última leitura. Retificação visual ainda está pendente.

Verificação observada: **60 Surefire + 63 Failsafe**, sem falhas/erros/skips; Failsafe inclui 62 integrações e um E2E real. Frontend: **377 testes em 74 arquivos**, tipagem, lint/arquitetura (307 arquivos) e build aprovados. E2E comprova preparação após resposta perdida, round-trip em duas sessões, imagem baixada com hash do arquivo aceito e os fluxos de agenda/NC/PDF anteriores. Modelo aplicado com 42 tabelas/78 FKs. Detalhes e logs em [progress.md](progress.md).

Trabalho novo permanece local, sem commit/push. Não representa entrega integral de AC01–AC17. As contagens e limitações abaixo são registros históricos.

## Registro anterior de 13/12/2026

Branch `feature/005-full-mvp-integration`, **15 tarefas concluídas e 135 abertas**.
Não há entrega integral de AC01–AC17. A continuação concluiu INT039, INT052 e INT074;
detalhes de implementação, testes vermelhos e limites em [progress.md](progress.md).

Atendimento da agenda agora exige OS concluída, revisão corrente confirmada e PDF
compatível. V20 preserva o documento usado no atendimento, inclusive após retificação,
e protege escrita direta/concorrência/replay. A agenda oferece download real com ator.
O proxy Vite preserva Host para evitar 403 CORS em gravações da mesma origem.
Indicadores `flapa-v2` acompanham início/conclusão explícitos; técnico não consulta
análise gerencial no perfil MVP. O radar mantém o ADR 003.

V21 acrescenta retirada lógica de foto em rascunho, com motivo, ator, versão e
auditoria atômicos, sem apagar bytes ou alterar conteúdo selado. Reenvio recupera
recibo original, mesmo após alterações posteriores. A tela preserva conteúdo em
conflito/perda do ACK e admite substituição por novo upload. Identificação central
e contraste da resposta selecionada também foram corrigidos.

Validações finais observadas: backend completo com 57 Surefire + 56 Failsafe, sem
falhas, erros ou skips; frontend com 364 testes em 70 arquivos, tipagem/build e
lint/arquitetura aprovados (284 arquivos); E2E real com duas sessões, Spring/PostgreSQL/Chromium,
agenda, cancelamento, reprogramação e hashes dos documentos anterior/retificado.
O cenário E2E final passou em 21,15 s (Maven total 24,058 s); também remove foto
na tela após perder a resposta já persistida, reenvia, recarrega e envia substituta
pelo input real, com checagens de foco, identificação, contraste e layout.

O preenchimento técnico desse cenário foi preparado pela API: não comprova a tela
de campo nem offline. Permanecem as tarefas abertas em [tasks.md](tasks.md),
incluindo início por programação, jornadas completas de execução/NC/liberação,
documentos/avisos, gráficos centrais, offline durável e homologação operacional.
Registro consolidado para o commit solicitado pelo usuário; sem push. O registro
abaixo é histórico; seus números não representam o estado atual.

## Registro anterior de 11/12/2026

Data: 11/12/2026. Branch: `feature/005-full-mvp-integration`.

## Resultado e limite do registro

A integração está em andamento. Das 150 tarefas, 8 estão concluídas e 142 permanecem abertas, algumas com implementação parcial. Este relatório registra o estado preparado para commit por solicitação do usuário; não representa conclusão da feature nem homologação integral de AC01–AC17.

As alterações acumuladas antes desta continuação foram preservadas. Os commits registram fatias do estado final; a validação descrita abaixo se refere ao conjunto integrado, sem alegar que cada commit intermediário foi executado isoladamente. A publicação no remoto não integra este registro.

## Comportamentos presentes

| Área | Implementação atual | Limite concreto |
| --- | --- | --- |
| Identidade operacional | Perfil `mvp-no-auth`, resolução de `X-Actor-Id`, diretório inicial, bootstrap opt-in, perfil e vínculos de frente; seleção sem senha no web | Ator declaratório; não comprova identidade. Isolamento integral dos rascunhos ainda pendente |
| Perfil autenticado | Cadeia separada, principal validado preservado; cabeçalho declarado não substitui JWT | Autenticação produtiva não foi homologada nesta feature |
| Transporte | JSON, corpo vazio/204, Blob, multipart, paginação Spring, cancelamento e descarte de contexto anterior, erros de campo, rede, resposta inválida e timeout | Timeout de escrita não comprova rollback; reconciliação durável por operação permanece pendente |
| Topologia e CORS | Proxy de desenvolvimento para Spring em 8080, base configurável no build; CORS opt-in com origens exatas e exposição de headers | Deploy, proxy reverso e TLS externos não foram ensaiados |
| Frota | Identificadores patrimônio/placa/série/QR no agregado e V14; consultas centrais com metadados; criação/edição, referências UUID, transferência, baixa e reativação consumidas pela tela | Filtros e resumos da tela ainda dependem da coleção carregada; histórico completo, datas, estados operacionais e demais aceites continuam abertos |
| Revisões | Retomada pelo histórico e maior número; perguntas/regras/evidências da versão preservada; metadados `checklist.id/number/name` no conteúdo | Projeção de identificação, inspetor e demais dados da execução ainda incompleta |
| Respostas e fotos | POST answers com `expectedVersion/responses`; condições centrais; multipart por item com UUID e versão sucessiva | Reconciliação de falha parcial/ACK, remoção, preview e download na jornada ainda pendentes |
| Não aplicável | Núcleo exige observação ou foto verificada quando NA é permitido; requisitos web aceitam foto identificada como alternativa | Nome de arquivo demonstrativo não comprova foto persistida. Demais regras propostas não foram silenciosamente aprovadas |
| Automação | E2E versionado de seleção/frota e workflow integrado Java 25/Node 22 | E2E cobre uma fatia; workflow remoto ainda não executado; não comprova notificações/offline |

INT009–INT012, INT014–INT015 e INT017–INT018 estão concluídas em [tasks.md](tasks.md). O detalhamento do trabalho parcial está em [progress.md](progress.md). A matriz [screen-coverage.md](screen-coverage.md) foi corrigida onde descrevia como locais integrações já presentes, mas continua parcial.

## Validação observada

Ambiente: Java 25.0.5.0.3, Maven Wrapper 3.10.2 e Node 22.16.0. PostgreSQL e Kafka reais embarcados nos testes apropriados. O Node 18 original do PATH não foi apresentado como ambiente de aprovação.

| Verificação | Resultado observado |
| --- | --- |
| `mvnw.cmd -o verify` após as alterações de backend | BUILD SUCCESS; 56 testes Surefire e 40 Failsafe, sem falhas, erros ou ignorados |
| `mvnw.cmd -o -Dit.test=MvpBrowserE2E -De2e.node=<Node22> verify` | BUILD SUCCESS; 1 cenário de navegador, 57,238 s; seleção, referências, cadastro, recarga, baixa e reativação com Spring/PostgreSQL |
| Testes web afetados após correção da justificativa demonstrativa | 57 aprovados em 8 arquivos |
| Build e lint web | Aprovados com Node 22; tipagem, formatação e fiscalização arquitetural incluídas |
| Suíte web completa para o commit | Resultado final registrado no fechamento abaixo |
| Workflow remoto, deploy, Compose e restauração | Não executados/homologados |

A primeira execução completa web após a regra de NA teve 336 aprovações e 1 falha: o nome do arquivo demonstrativo havia sido aceito como foto. Foi acrescentada regressão específica, confirmada a falha e corrigida a distinção entre nome e evidência identificada. Os 57 testes afetados passaram depois; o resultado completo final é registrado separadamente.

As regressões de respostas/upload, retomada, metadados históricos, NA, rede, resposta HTML e timeout foram executadas antes da produção e falharam pelo comportamento esperado. CORS teve dois testes vermelhos por falta de headers antes da configuração. Essas evidências não reconstroem retroativamente o TDD das alterações herdadas.

Logs locais: `target/feature005-final-backend.log`, `target/feature005-browser.log`, `target/feature005-cors-red-retry.log`, `target/feature005-cors-green.log`, `target/feature005-affected-final.log` e `target/feature005-commit-*`. Capturas e log E2E: `target/e2e/`. Esses artefatos temporários são ignorados pelo Git.

## Trabalho ainda necessário

O inventário campo a campo e as regras propostas de produto precisam ser consolidados antes das implementações dependentes. Permanecem os fluxos completos de publicação, agenda, inspeção de campo, classificação/conclusão, tratamento e liberação, documentos, notificações e preferências, home/radar centrais, offline durável e homologação cruzada.

Ainda existem fontes demonstrativas nas composições operacionais. A existência de endpoints de backend ou de testes de componente não comprova que essas telas já estejam integradas. Não foram reduzidos os aceites para encerrar tarefas.

Docker CLI disponível, mas o daemon `desktop-linux` não respondeu mesmo após tentativa de iniciar Docker Desktop. PostgreSQL/Kafka embarcados permitiram as verificações descritas; ambiente reproduzível em containers e restauração continuam sem comprovação. Não há promessa de RTO/RPO, push, APK ou implantação produtiva.

## Documentação e versionamento

Incluídos o ADR 005, a especificação/plano/tarefas/matrizes/runbook da feature, o contrato ampliado de conteúdo e os diagramas de estudo já presentes no workspace. Os PNGs em `docs/study-diagrams` são documentação permanente fornecida no trabalho acumulado; não são capturas temporárias da validação.

Mensagens seguem [docs/commit-guide.md](../../docs/commit-guide.md): Conventional Commits em português, com Contexto, Alterações e Validação. Código, automação e documentação são separados por responsabilidade. Nenhum `.env` real, banco, dependência instalada, log ou artefato `target` integra os commits.

## Fechamento das verificações para commit

Em preenchimento após a suíte web completa. A feature permanece em andamento independentemente do resultado dos gates técnicos.
