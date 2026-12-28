# Plano técnico — Feature 005

Atualização em 27/12/2026: E1–E7 aprovadas, 90 IDs concluídos e 60 abertos. Gate e limites em [e7-acceptance.md](e7-acceptance.md). Próxima entrega é E8; diagnósticos históricos abaixo são conciliados pelo estado atual de tasks.md/progress.md.

Branch: `feature/005-full-mvp-integration`, derivada de `feature-003`. Implementação em andamento; evidências e limitações em [progress.md](progress.md). A refatoração anterior é a base arquitetural e visual preservada.

## Organização e diagnóstico

[tasks.md](tasks.md) acompanha MVP01–MVP09. O [detalhamento original](tasks-detailed.md) conserva os aceites INT/UI e a [matriz](task-mapping.md) cobre seus 150 IDs. A reformulação preserva decisões aceitas, evidência e critérios AC01–AC17.

| Feature | Diagnóstico do reaproveitamento e esforço residual | Dependências |
| --- | --- | --- |
| MVP01 Preparar a operação | Acesso declaratório, catálogo, frota e publicação existentes. Completar as telas e regras residuais. Esforço alto. | MVP09 transversal |
| MVP02 Programar o trabalho | Agenda e decisões centrais com testes API/E2E. Início e retomada pela programação integrados nesta continuação. Finalização web com PDF/atendimento integrada; planejamento residual. Esforço médio. | Preparação mínima de MVP01 |
| MVP03 Executar a inspeção | OS, revisões, respostas, evidências e formulário compartilhado aproveitáveis. Campo programado integrado ao início e à retomada centrais. Classificação e finalização web integradas; preparação completa e medições residuais. Esforço alto. | MVP01 e MVP02 quando programada |
| MVP04 Corrigir e liberar | Concluída na E6: comprovação/ciclos, decisão independente, reinspeção vinculada e liberação separada, com gate e evidências em e6-acceptance.md. UI038 foi encerrada com os avisos da E7. | MVP03 |
| MVP05 Confirmar e documentar | PDF, retificação e atendimento preservado têm cobertura API/E2E. Confirmação, emissão e download pela tela integrados; retificação visual e PDF de programação residuais. Esforço médio. | MVP03 e dados pertinentes de MVP04 |
| MVP06 Acompanhar por avisos | Concluída na E7: eventos/audiência/origem, caixa/leitura/polling, preferências e pipeline real sob falhas/replay. Ver e7-acceptance.md. | Fatos MVP02–MVP05 |
| MVP07 Trabalhar sem conexão | Revisão preparada/fila/arquivos duráveis comprovados na E5 e preferência preservada na E7. Abertura/finalização offline e escopo integral da E11 pendentes. Esforço alto. | Contratos MVP01–MVP03 e MVP05 |
| MVP08 Consultar resultados | Projeções centrais e fórmulas testadas. Completar painéis web, entrada de amostras e origem. Esforço alto. | Fatos confiáveis MVP02–MVP05 |
| MVP09 Homologar e operar | CI, runbook, inventário e E2E parcial existentes. Cobertura integral e restauração pendentes. Esforço transversal alto. | Cada feature em validação |

O diagnóstico inicial encontrou PaginaInspecaoCampo carregando equipamentosCampo/gruposCampo e salvando estado local enquanto a agenda enviava programacaoId pela URL. O incremento executado conecta esse ID à abertura e à retomada da OS/revisão central e reutiliza o formulário de execução. A continuação integrou classificação e finalização web com recuperação por etapa. O trabalho residual de execução inclui preparação completa, medições e demais aceites de campo. Evidência do início e da retomada está em progress.md.

## Estratégia de entrega

Ordem aceita em 26/12/2026: E6 correção/reinspeção/liberação → E7 notificações/configurações → E8 documentos/acesso às revisões. E7 integra a Onda 1; E8 inicia a Onda 2. Os identificadores INT/UI mantêm seu significado.

Marco A valida preparação, programação, execução, tratamento/liberação e documento online, com avisos necessários à jornada. Marco B valida continuidade em campo e avisos sob falha. Marco C encerra análises e homologação do escopo contratado. Offline e notificações permanecem no escopo aprovado.

Executar fatias com contrato, teste vermelho, caso de uso, adaptador/tela e cenário integrado. Preservar UUIDs sob retry e distinguir duas reservas do mesmo dia. Usar evidência histórica como base e executar checks afetados quando alterar comportamento. Reorganização de itens conserva pendências funcionais. Os níveis de esforço consideram as lacunas observadas, sem estimar prazo ou contar agrupamento como código entregue.

## Desenho e preservação de responsabilidades

Backend mantém monólito modular, domínio Java puro, casos de uso e persistência JDBC por proprietário. Contratos entre módulos passam por `api`. Migrações novas após V12, numeradas após atualizar a branch-base no início da implementação para evitar colisão com trabalho de outros desenvolvedores. Não renumerar migration aplicada nem duplicar a feature 004 de outro desenvolvedor.

Frontend mantém `domain`, `application`, `infrastructure`, `presentation` e montagem em `app/composicao`. O cliente HTTP é mecanismo compartilhado; mapeadores de equipamento/checklist/NC pertencem aos respectivos módulos. Introduzir cache ou dependência de consultas somente se o fluxo real justificar; começar com contratos assíncronos, cancelamento e invalidação explícitos.

Identidade sem autenticação segue ADR 005: perfil `mvp-no-auth`, seleção de ator provisionado, cabeçalho `X-Actor-Id`. Diretório inicial precisa contrato que não dependa de ator já selecionado. Não alterar núcleo para conhecer Jwt/servlet. No modo autenticado, cabeçalho não substitui o principal validado. A manutenção desse perfil é regressão de capacidade existente, não requisito de login para o MVP.

Preferir origem única web/API no ambiente integrado. Desenvolvimento usa proxy configurável para a porta real do Spring; se houver origens distintas, definir CORS com métodos/cabeçalhos necessários e exposição dos headers de paginação. Downloads precisam cliente binário com identidade declarada e revogação de object URLs.

## Integridade entre operações

Definir fronteira explícita de início/conclusão: não traduzir OPEN em “concluída” por existência de resposta. Conclusão persiste estado e horário centrais e só é anunciada quando todas as etapas obrigatórias obtêm resultado confirmado. Se etapas forem distintas, guardar os IDs/resultados e retomar após falha, sem inventar transação distribuída no navegador.

Selagem/NC/histórico/outbox continuam na transação local existente. Vinculação de agenda, confirmação e documento precisam regras explícitas de retry. PDF indisponível não deve duplicar inspeção nem desfazer implicitamente fato já confirmado. Liberação é decisão própria e pode ter documento complementar sem reescrever PDF anterior.

Resposta e upload usam versões sucessivas. Em erro parcial, recarregar estado central e reconciliar pela identidade estável antes de repetir; não criar nova evidência só porque o ACK não chegou. Conteúdo selado não recebe edição. Rascunhos locais anteriores devem ser exportáveis e segregados; nenhuma importação automática de fixtures para o banco.

## Offline

Preparar catálogo e revisões necessárias antes de sair da rede. IndexedDB ou mecanismo durável equivalente para rascunho, bytes e fila; gravação da edição e operação local atômica. Payload fica imutável após início do envio. Dependências coordenam ordem → revisão → respostas → arquivos → selagem → confirmação. Cliente usa comandos efetivamente suportados pelo codec do servidor; preencher lacunas no protocolo com testes e documentação, sem declarar suporte inexistente.

Definir retenção e limpeza de blobs/ACK, tratamento de quota e conflito por agregado. Service worker somente onde necessário para abrir a aplicação sem rede, com versionamento de cache e atualização que preserve fila. Não colocar catálogos/métricas de toda empresa na fila de um técnico por padrão. PWA/web é o alvo desta feature; APK permanece separado.

## Qualidade e evidência

Comandos existentes: na raiz, `./mvnw verify` ou `.\mvnw.cmd verify` em Java 25; em frontend, `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test:run`, `npm run build` no Node 22 adotado pelo CI. Confirmar executáveis/versões antes de registrar aprovação. PostgreSQL real/embarcado para migrations/locks; Kafka real ou embarcado para contratos de mensageria. Navegador precisa chamar o Spring real no E2E.

Adicionar a infraestrutura E2E reprodutível no repositório, não depender de `target/frontend-qa` local. Registrar seed de homologação separado de dados operacionais e mais de 50 linhas para paginação. Validar gestor/técnico em contextos distintos, recarga, falha parcial, conflito, sem conexão, broker parado, repetição e restauração. Regressão visual conserva abas/filtros de Jônathas e cadastro/checklist de Gleidson.

Nesta entrega documental foram revisados conteúdo, referências e IDs; os testes de runtime ficam nas tarefas. Encerramento exige relatório com comandos/resultados realmente executados, limitações e evidências ligadas a AC01–AC17. Commit/push só mediante pedido; não incluir logs, imagens temporárias, dependências ou banco no versionamento.
