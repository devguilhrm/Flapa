# Progresso de implementação — Feature 005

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
