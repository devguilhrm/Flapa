# Registro histórico do estado parcial de 10/12/2026

A continuação foi encerrada em 11/12/2026. Consulte o [relatório final](final-report.md). As pendências listadas neste registro descrevem aquele momento, não o estado atual.

Em 10/12/2026 o usuário pediu para commitar o trabalho realizado até este ponto. Isso autoriza uma entrega parcial antes de RF66. O trabalho continua na branch `feature-003`, no repositório FLAPA. Este registro não declara as 66 tarefas concluídas.

## Código implementado

| Trabalho | Arquivos ou destinos | Evidência observada |
| --- | --- | --- |
| Mapa de consumidores e movimentos | `inventory.md`; módulos abaixo | 90 referências legadas identificadas antes dos movimentos; 54 arquivos inicialmente movidos com atualização de consumidores. |
| Organização por capacidade | `frontend/src/modules/{checklists,inspecoes,equipamentos,indicadores}` | Não há arquivos produtivos nos antigos `features`, `services`, `models` e `data` globais. Typecheck e rotas cobertas na suíte aprovados. |
| Contratos públicos | `modules/*/api` | Entradas de domínio/aplicação e componentes públicos com consumidores reais. Entradas de UI separadas por componente para evitar carregar CSS de outras rotas pelo mesmo barrel. |
| Composição por fluxo | `frontend/src/app/composicao` | Agregador `app/composicao.ts` removido, com consumidores migrados; fiscalização sem ciclo de execução. |
| Modelo e rascunho de checklist | `preenchimento/application/consultar-modelos.ts`, `domain/contratos.ts`, `infrastructure/{rascunhos-local,definicoes-http}.ts` | Casos existentes de modelos e rascunhos passam; chaves locais conservadas. |
| Execução de checklist | `execucao/application/executar.ts`, `domain/execucao.ts`, `infrastructure/{execucao-http,execucao-local,rascunho-local}.ts` | Separação entre seleção de fonte, coordenação e I/O; carregamento, salvamento, anexo e conflito existentes cobertos pelos testes. |
| Requisitos de resposta | `preenchimento/domain/requisitos.ts`; projeções de pendências nos dois fluxos | Uma política de requisitos com diferenças explícitas de contexto. Mensagens e forma de reconhecer evidência preservadas. A edição legada não exibia justificativa de N/A; a consulta exige. Essa diferença está explícita, não foi resolvida por mudança silenciosa de negócio. |
| Identidade e horário de resposta | `preenchimento/application/responder.ts` | Geração de ID e relógio injetados na edição das respostas; hooks chamam a operação. |
| Consulta e armazenamento de inspeções | `inspecoes/registros/{domain,application,infrastructure}` | Fonte em memória identificada como demonstrativa; consulta e operações com repositório injetado. |
| Filtros e contagens | `registros/domain/{consulta,filtros}.ts`, `application/consultar.ts` | Novos casos de frente, situação, equipamento, criticidade e limites de período; relógio explícito para datas relativas. |
| Tratamento e histórico de NC | `ocorrencias/domain/tratamento.ts`, `application/{gerenciar,tratar,registrar-historico}.ts` | Validação e eventos fora do hook, com relógio e ator injetados. Identidade demonstrativa preservada na composição. |
| Consistência de NC | `ocorrencias/application/gerenciar.ts` | Regressão demonstrou histórico com resolução após falha de armazenamento. Agora a ocorrência é gravada antes de registrar a alteração; falha do observador tenta restaurar o registro anterior. Testes de falha e restauração aprovados. Não é uma transação durável entre abas ou servidor. |
| Visão geral | `indicadores/visao-geral`; `app/composicao/home.ts` | Apresentação migrada; antiga ponte `homeDados.ts` removida. Fonte montada a partir de operações dos proprietários; cálculo permanece puro. |
| Exemplos de campo | `inspecoes/campo/infrastructure/exemplos.ts` | Dados demonstrativos retirados do domínio. Estado inicial e definição recebidos pela aplicação. |
| Conflito de agenda | `manutencao/planejamento/domain/conflitos-inspecoes.ts`, `application/validar-inspecoes.ts` | Regra retirada da composição; casos de sobreposição, responsável diferente e horários contíguos aprovados. |
| Leitura e salvamento assíncronos | Hooks de execução e preenchimento | Duas regressões demonstradas antes da correção: leitura antiga substituindo a recente e mensagem de salvamento antigo após trocar equipamento. Ambas passam com invalidação do contexto de tela. A operação persistente em andamento não é cancelada nem descartada. |
| Erros de transporte | `frontend/src/lib/{erro-api,erros,api}.ts` | Erro tipado, status seguro, leitura de `code/detail/fieldErrors` do backend e compatibilidade com `fields`; proxy sem JSON e resposta 204 cobertos. |
| Tema | `configuracoes/preferencias/{application/tema,infrastructure/tema-local}.ts`, `app/composicao/tema.ts` | Provider aplica o estado ao DOM e consome preferência; armazenamento no adaptador. Testes existentes aprovados. |
| Escrita e código sem consumidor | Hooks, imports, antigos componentes globais | Cabeçalhos decorativos removidos; imports organizados; removidos controller HTML de equipamento e UI de acesso/seletores sem consumidores. Licenças dos componentes de terceiros mantidas. |
| CSS por responsabilidade | `styles/index.css`, estilos dos proprietários, `components/{periodo,status}` | Manifesto de cascata global, calendário e selos compartilhados; componentes carregam seus estilos. Ordem original de CSS restaurada após detectar regressão de imports. Parte da auditoria global ainda está aberta. |
| Correções responsivas observadas | CSS de ocorrências e agenda | Busca de ocorrências ajustada para coluna no celular; tooltip das últimas barras deixa de ultrapassar a borda. Verificação visual final dos 54 cenários ainda pendente. |
| Fiscalização arquitetural | `frontend/scripts/{architecture-policy,check-architecture}.mjs`, `architecture.test.mjs` | 251 arquivos produtivos fiscalizados: núcleo, I/O na apresentação, contratos públicos e ciclos. Sete testes exercitam aceitação e rejeição de dependências. |

## Validação deste estado

- Referência antes das mudanças: **280 testes em 47 arquivos aprovados**.
- Estado atual: **304 testes em 53 arquivos aprovados** (`npm run test:run -- --reporter=dot`).
- `npm run lint`: aprovado, incluindo formatação e fiscalização arquitetural.
- `npm run build`: aprovado, incluindo `tsc --noEmit` e geração do bundle Vite.
- Execução local desses gates: Node 18.18.1. Node 22.16.0 foi localizado e executado, mas a instalação limpa e a bateria completa sob Node 22 ainda não foram feitas.
- Testes de regressão de NC e respostas assíncronas falharam pelos comportamentos esperados antes das correções e passaram depois.
- Foram capturados 54 cenários de referência e 54 cenários intermediários no Chrome headless, em 1440/820/390 px, claro/escuro, com perfis administrador e técnico. Não houve erro JavaScript nessas capturas intermediárias.
- A comparação de medidas detectou e permitiu corrigir inversões de CSS em checklist/equipamento. A referência isolada exigiu correção de acesso às fontes antes de comparar medidas. Isso não é uma aprovação visual final.

## O que falta antes do fechamento global

1. Completar a caracterização e a revisão de evidências por tarefa, sem marcar revisões não executadas como prontas.
2. Conferir todos os contratos literais de armazenamento, rotas e eventos após os movimentos; o inventário inicial já foi obtido.
3. Revisar cobertura/configuração de testes e reproduzir instalação e gates na versão Node do CI. O workflow remoto ainda não foi observado.
4. Concluir a revisão de indicadores, fontes, fórmulas e navegação detalhada; as implementações existentes continuam com testes aprovados, mas a auditoria planejada ainda não está encerrada.
5. Concluir revisão específica de agenda, gestos, campo, equipamentos e componentes compartilhados; não criar extrações apenas por tamanho de arquivo.
6. Terminar auditoria de seletores globais, tokens e acessibilidade e executar a comparação visual final, incluindo as duas correções de celular.
7. Atualizar integralmente os guias dos fluxos e revisar o diff final, incluindo helpers e possíveis dependências não alcançadas pelas verificações atuais.
8. Executar os gates globais RF61–RF65 depois das etapas restantes; RF66 continua aberto.

O backend não foi alterado por esta refatoração. Autenticação real, novos endpoints, PDF e offline durável continuam fora desse trabalho. Build e fontes demonstrativas não representam homologação HTTP com o backend.
