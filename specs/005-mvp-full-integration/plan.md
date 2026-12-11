# Plano técnico — Feature 005

Branch: `feature/005-full-mvp-integration`, derivada de `feature-003`. Implementação em andamento; evidências e limitações em [progress.md](progress.md). A refatoração anterior é a base arquitetural e visual preservada.

Revisão de cobertura: [tasks.md](tasks.md) contém 150 tarefas, INT001–INT110 e UI001–UI040. Os grupos UI detalham cada superfície do frontend e são obrigatórios dentro das respectivas fatias, antes da homologação P11. O inventário `screen-coverage.md` será produzido em UI001, com rastreabilidade campo/ação→contrato→persistência/derivação→teste; o encerramento UI040 bloqueia INT110. Não há autorização para eliminar controles a fim de ocultar contrato ausente.

## Estratégia de entrega

Fatias verticais: contrato + teste vermelho + backend mínimo + adaptador/caso de uso web + tela + teste HTTP/PostgreSQL e navegador real. Não fazer primeiro uma troca global de todos os repositórios: o frontend possui contratos síncronos locais que exigem migração cuidadosa para operações assíncronas.

| Fase | Resultado verificável | Dependências | Tarefas |
| --- | --- | --- | --- |
| P0 | Contratos por campo, regras consolidadas e ambiente preparado | Esta documentação | INT001–INT008 |
| P1 | API sem Bearer, ator selecionável e transporte correto | P0 | INT009–INT018 |
| P2 | Frota e catálogo real recuperáveis em outra sessão | P1 | INT019–INT028 |
| P3 | Checklist publicado e execução vinculada à versão | P2 | INT029–INT035 |
| P4 | Agenda central, atribuição, reprogramação e decisão | P2/P3 | INT036–INT043 |
| P5 | Inspeção real com início, respostas, fotos e conclusão | P3/P4 | INT044–INT058 |
| P6 | Tratamento de NC e liberação separados e auditáveis | P5 | INT059–INT068 |
| P7 | PDF de revisão confirmada e retificação | P5/P6 | INT069–INT074 |
| P8 | Notificações centrais com replay e leitura | P5/P6 | INT075–INT081 |
| P9 | Análise e radar conciliados com fontes centrais | P2/P4/P5/P6 | INT082–INT090 |
| P10 | Offline web com arquivos, ACK e conflito | P1/P3/P5; contrato preparado desde P0 | INT091–INT099 |
| P11 | Homologação integrada, operação e entrega | Todas | INT100–INT110 |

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
