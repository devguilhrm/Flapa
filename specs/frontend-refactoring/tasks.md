# Tarefas da refatoração completa do frontend

Estado atual: **RF01–RF66 concluídos e verificados**. O [relatório final](final-report.md) registra as decisões e evidências. As tarefas abertas não são declarações de defeito em todos os arquivos citados: algumas são revisões para confirmar responsabilidades e preservar o que já está correto.

Cada ID corresponde a um resultado verificável. Só marcar uma tarefa depois de implementar ou concluir a revisão prevista, registrar arquivos alterados e informar a evidência observada. Não marcar uma tarefa como concluída apenas porque outra parecida já foi feita.

**Regra de commits:** nenhum novo commit de implementação antes de concluir a refatoração e os gates RF61–RF65. RF66 é a última tarefa. Os commits locais anteriores já existem e não são modificados por este planejamento.

**Exceção autorizada posteriormente pelo usuário:** em 10/12/2026 foi solicitado “commite o que foi feito até agora”. O estado parcial é commitado após validar o código atual; isso não encerra RF66 nem as tarefas restantes. Evidências e pendências estão em [progresso da execução](progress.md).

## Base já realizada

- [x] Frontend incorporado ao repositório FLAPA, branch `feature-003`, sem Git aninhado ativo.
- [x] Formatação inicial de TypeScript, TSX e CSS e configuração de Prettier e EditorConfig.
- [x] Correção dos caminhos dos dados de checklist/inspeção e dos tipos duplicados.
- [x] Separação inicial de `RegistrosInspecoes`, `PainelOcorrencias` e `PainelNaoConformidades`.
- [x] Separação inicial de domínio, aplicação e fonte local da visão geral.
- [x] Gate arquitetural inicial e workflow de frontend adicionados.

Evidência histórica: commits `0acb0de`/`0c6ebab`, com 280 testes, tipagem, lint e build aprovados naquela entrega. Isso não encerra as tarefas abaixo.

## Etapa 1 — Preparar o trabalho

- [x] **RF01 — Inventariar consumidores e responsabilidades.** Mapear imports de `features`, `services`, `models`, `data`, `modules` e `app/composicao`, incluindo mocks, estilos e imports dinâmicos. **Saída:** tabela origem → consumidor → proprietário → destino, com cada ponte temporária identificada.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF02 — Registrar os contratos que não podem mudar.** Levantar rotas, parâmetros de URL, nomes de eventos do navegador, chaves e formatos de armazenamento, IDs, endpoints e DTOs em uso. **Aceite:** exemplos de dados salvos antes da refatoração são legíveis depois dela.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF03 — Estabelecer a referência funcional e visual.** Reexecutar tipagem, lint, suíte e build; registrar as telas de equipamento, checklist, ordens, ocorrências, agenda, home e radar nos dois temas e larguras representativas. **Aceite:** referência identificada para comparação; falhas existentes registradas antes das mudanças.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF04 — Completar caracterização onde faltar cobertura.** Revisar os testes dos fluxos que serão movidos; acrescentar somente os cenários observáveis sem proteção. Priorizar conflito de rascunho, falha de gravação, filtros combinados, retorno de evidências e cancelamento de leitura assíncrona. **Aceite:** demonstrar o comportamento atual com entradas controladas.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.

## Etapa 2 — Escrita, nomes e verificações

- [x] **RF05 — Consolidar as convenções de escrita.** Registrar nomes de arquivos, componentes, hooks, regras, DTOs e portas, mantendo o vocabulário existente do frontend. **Aceite:** um único guia coerente com `frontend/AGENTS.md`; sem impor nomenclatura Java a funções React.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF06 — Revisar escrita além do formatador.** Inspecionar condições aninhadas, expressões ternárias, callbacks extensos, nomes genéricos e comentários que apenas narram o código. Priorizar os fluxos alterados. **Aceite:** funções com intenção clara, guardas quando melhorarem a leitura e comentários que expliquem decisões; sem divisão arbitrária por quantidade de linhas.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF07 — Eliminar duplicidades e código sem consumidor.** Conferir helpers, tipos, constantes, componentes e arquivos legados com busca e ferramentas TypeScript. **Aceite:** cada remoção tem evidência de ausência de uso, incluindo composição, testes e imports dinâmicos.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF08 — Completar a verificação de imports.** Evoluir `frontend/scripts/check-architecture.mjs` para fiscalizar as fronteiras definidas em RF01, inclusive acesso à infraestrutura privada de outro módulo e ciclos. **Aceite:** exemplos proibidos são detectados e contratos públicos válidos são aceitos; exceções reais ficam explícitas.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF09 — Fiscalizar apresentação e compartilhamento.** Detectar acesso direto a armazenamento/HTTP em páginas e hooks e dependência de componentes compartilhados em páginas específicas. **Aceite:** exceções técnicas, como eventos de teclado e DOM para foco, não são confundidas com persistência ou regras de negócio.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF10 — Tornar os gates reproduzíveis.** Revisar scripts npm, versão de Node, lockfile e `.github/workflows/frontend.yml`. **Aceite:** instalação limpa e mesmas verificações de CI executáveis localmente; nenhuma dependência nova sem consumidor.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.

## Etapa 3 — Contratos e composição

- [x] **RF11 — Definir o proprietário dos tipos de inspeção.** Migrar `frontend/src/models/inspecoesModel.ts` para o domínio dono, distinguindo entidade, projeção de listagem e DTO HTTP. **Aceite:** um contrato por conceito e todos os consumidores apontando para seu proprietário.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF12 — Encerrar as duplicidades de checklist.** Comparar `modules/checklists/execucao/domain/dados.ts`, `preenchimento/domain/dados.ts` e `models/checklistsModel.ts`. **Aceite:** diferenças entre formato HTTP e dados internos explícitas em mapeadores; ponte removida quando não houver consumidor.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF13 — Definir contratos entre capacidades.** Mapear consumo de equipamento, inspeção, checklist, agenda e histórico. **Aceite:** módulos recebem contratos de leitura/escrita do proprietário; não importam adaptadores privados de outro módulo.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF14 — Retirar regras da composição.** Examinar a validação de conflito de agenda e demais decisões em `frontend/src/app/composicao.ts`. **Aceite:** regra no domínio/caso de uso com teste; composição apenas injeta dependências e integra contratos.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF15 — Dividir a composição por fluxo.** Organizar `app/composicao` conforme os consumidores e dependências reais, sem um arquivo global que obrigue carregar todos os fluxos. **Aceite:** ausência de ciclo e inicialização prematura; rotas lazy continuam carregando.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF16 — Organizar exemplos e seeds.** Transferir dados de `src/data` para a infraestrutura proprietária, atualizar consumidores e impedir que exemplos se tornem fonte operacional por acidente. **Aceite:** mesmos IDs e conteúdo demonstrativo, seleção da fonte explícita e sem referências ao diretório removido.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.

## Etapa 4 — Checklist: separar modelo, execução e persistência

- [x] **RF17 — Separar consulta de modelos e definições HTTP.** Desmembrar `services/checklists/modelos.ts` entre consulta de modelos, adaptador HTTP de versões/categorias e mapeadores. **Aceite:** aplicação não conhece `requisitarApi`; categoria e modelo retornam os mesmos campos atuais.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF18 — Isolar rascunho por modelo/equipamento.** Extrair chave, leitura, gravação e exclusão de `modelos.ts` para repositório local, consumido por caso de uso. **Aceite:** chave `flapa-checklist-rascunho-*` e tratamento atual de dados inválidos preservados; erro de gravação observável.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF19 — Separar execução HTTP e demonstrativa.** Refatorar `services/checklists/execucao.ts` em contratos, coordenação e adaptadores para cada fonte. **Aceite:** carregamento, lote de respostas e upload seguem o mesmo contrato de aplicação, sem seleção de modo espalhada pelo hook.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF20 — Isolar concorrência e versão do rascunho.** Retirar acesso a armazenamento da coordenação da execução; definir a garantia de comparação de `versaoBase` no adaptador local. **Aceite:** versão conflitante não sobrescreve respostas; teste entre duas leituras preservado. Não alegar atomicidade entre abas sem implementá-la.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF21 — Dar uma origem às regras de pendência.** Comparar `calcularPendencias` do serviço com `consultarPendencias` do domínio. **Aceite:** a mesma regra usa política explícita quando modo, severidade ou mensagem diferirem; nenhuma fusão que elimine diferença funcional legítima.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF22 — Separar anexação de evidência e estado de tela.** Revisar `enviarEvidencia`, geração de IDs, mapeamento do lote e atualização das respostas. **Aceite:** nenhuma coerção de tipo esconde resposta sem ID; ordem salvar → anexar e comportamento de falha parcial cobertos sem mudar silenciosamente o contrato.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF23 — Simplificar os hooks de checklist.** Refatorar `preenchimento/presentation/hooks/useChecklist.ts` e `features/checklists/components/lógica/useExecucaoChecklist.ts`. **Aceite:** hooks mantêm seleção, foco, carregamento e mensagens; regras e persistência são chamadas de aplicação. Mover a apresentação legada para seu módulo com imports/testes atualizados.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF24 — Retirar as pontes do checklist.** Atualizar `app/composicao/preenchimento.ts`, remover `infrastructure/compatibilidade.ts` e serviços globais quando perderem consumidores. **Aceite:** testes de preenchimento, execução, rascunho, evidência e conflito aprovados; nenhuma dependência restante dos caminhos antigos.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.

## Etapa 5 — Ordens de serviço, filtros e não conformidades

- [x] **RF25 — Separar repositório e operações de inspeção.** Refatorar `services/inspecoes/inspecoes.ts`; definir porta de leitura/escrita e manter a fonte em memória como adaptador explicitamente demonstrativo. **Aceite:** consulta e alteração não dependem de um estado global sem proprietário; comportamento dos consumidores preservado.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF26 — Extrair consultas da listagem.** Retirar de `useInspecoes.ts` a adaptação da inspeção, filtro por frente, pesquisa, situação e contagens. **Aceite:** regras puras com casos por código, equipamento, responsável e situação; resultados e exclusão atual de rascunhos preservados.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF27 — Extrair filtros de ocorrências.** Separar busca, situação, equipamento, criticidade, período, opções encadeadas e contagem de resultados. **Aceite:** mesmos resultados dos filtros de Jônathas, inclusive combinação e limpeza; datas controladas nos testes.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF28 — Explicitar a interpretação de datas.** Revisar `interpretarDataTexto`, datas relativas, datas brasileiras e limites do período da consulta. **Aceite:** relógio recebido por parâmetro e exemplos de borda; manter comportamento vigente ou abrir correção com aceite próprio caso haja mudança necessária.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF29 — Separar persistência e exemplos de NC.** Extrair `services/inspecoes/ocorrencias.ts` para repositório local e fonte demonstrativa. **Aceite:** mesmo formato de `flapa-ocorrencias-v1`; dados inválidos continuam produzindo erro visível, sem substituir silenciosamente por exemplos.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF30 — Desacoplar o registro de histórico.** Substituir o import de `app/composicao` dentro do serviço de ocorrências por uma porta/observador recebido na composição. **Aceite:** infraestrutura não depende da montagem global; falha de histórico ou armazenamento tem comportamento explícito e testado.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF31 — Extrair a regra de tratamento de NC.** Mover validação de verificação, normalização dos textos e descrição das mudanças para o domínio de ocorrências. **Aceite:** tentativa de concluir NC que exige verificação continua rejeitada, e histórico descreve a mudança efetiva.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF32 — Criar casos de uso de tratamento e encaminhamento.** Tirar de `useInspecoes.ts` a gravação e criação de eventos de histórico; receber repositório, relógio e identidade pelo contrato adequado. **Aceite:** falha de gravação não apresenta sucesso; regra não depende de React. Não transformar a identidade demonstrativa em autenticação real.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF33 — Reduzir o hook a estado de apresentação.** Deixar no hook parâmetros da rota, estado dos filtros, seleção e expansão, carregamento e feedback. **Aceite:** consultas e comandos são chamados por contratos, sem negócio duplicado dentro do hook.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF34 — Concluir a migração da apresentação de ordens.** Migrar `features/inspecoes` para o módulo proprietário, preservando seções, estilos e responsabilidades dos componentes já extraídos. **Aceite:** lista, filtros, abas, calendário e abertura do tratamento continuam funcionais, inclusive links da home.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF35 — Remover serviços e imports antigos de inspeção/NC.** Atualizar consumidores e testes, procurando imports dinâmicos e mocks. **Aceite:** nenhum consumidor dos caminhos removidos; regressões de listagem, filtros e tratamento aprovadas.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.

## Etapa 6 — Visão geral, histórico e radar

- [x] **RF36 — Desacoplar a fonte local da home.** Revisar `indicadores/visao-geral/infrastructure/fonte-local.ts` depois da migração dos serviços. **Aceite:** fonte recebe contratos dos módulos e não importa serviços globais ou infraestrutura privada de outro fluxo.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF37 — Revisar a consolidação da home.** Confirmar responsabilidade de `consolidar.ts`, `calcular.ts`, `respostas.ts` e `datas.ts`; remover duplicidade com regras de checklist sem apagar diferenças de contexto. **Aceite:** mesmas contagens, conformidade, exclusões e origem dos registros; fonte fake suficiente para testar consolidação.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF38 — Migrar a apresentação da home.** Organizar `features/home` em `indicadores/visao-geral/presentation`, atualizando rotas, imports e testes. **Aceite:** carregar, filtrar, abrir análise e navegar pelo gráfico preservam os resultados; `homeDados.ts` deixa de ser necessário.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF39 — Revisar contratos de histórico e conclusões.** Conferir `indicadores/historico`, `conclusoes` e `panorama`, distinguindo fatos, projeções e exemplos. **Aceite:** consultas não alteram os registros para formar um gráfico; identidade e origem permitem detalhamento e evitam duplicação.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF40 — Separar regra e renderização no radar.** Revisar `RadarMetricasPagina.tsx`, `PainelConfiabilidade.tsx` e seus cálculos consumidos. **Aceite:** página coordena filtros e seleção; fórmulas ficam no domínio e não são repetidas em componentes.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF41 — Conferir cálculos e contrato do radar.** Documentar a fórmula e localizar a única implementação consumida de MTBF, MTTR, disponibilidade, Pareto e R(t). **Aceite:** fixtures preservam resultados, denominador zero, ordenação e acumulado; não mudar a definição aceita de falhas resolvidas durante a refatoração.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF42 — Reduzir acoplamento entre gráficos e tabelas.** Revisar os componentes de `conclusoes`, `historico`, `panorama` e radar. **Aceite:** seleção compartilhada tem dono explícito; gráficos e tabelas usam o mesmo recorte sem duplicar estado derivável.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF43 — Validar navegação e isolamento das fontes.** Rever links de gráfico para equipamento, inspeção ou ocorrência e escolha entre dados demonstrativos e operacionais. **Aceite:** filtros e IDs são preservados na navegação; nenhuma homologação com API é presumida a partir de dados locais.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.

## Etapa 7 — Agenda e inspeção de campo

- [x] **RF44 — Extrair política de conflitos da agenda.** Mover de `app/composicao.ts` a comparação de responsáveis e sobreposição entre ordem e inspeção para domínio/aplicação de planejamento. **Aceite:** teste de intervalo, horários contíguos e responsável distinto; composição só conecta fontes.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF45 — Revisar comandos da agenda.** Conferir `application/agendar`, `alterar`, `registrar-alteracao` e integração com `manutencao/planejamento`. **Aceite:** criar, mover, excluir e desfazer mantêm IDs, estados e ordem de persistência; nenhuma regra em callback de montagem.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF46 — Separar editor, calendário e gestos por responsabilidade.** Revisar `QuadroEquipe`, `EditorAgendaEquipe`, `SwipeRow`, `GlideSelect` e `PainelDisponibilidade`. **Aceite:** extrações reduzem mistura de gesto, edição e apresentação; teclado, toque e tela cheia continuam cobertos.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF47 — Revisar fronteira de persistência de campo.** Conferir `inspecoes/campo/application/estado.ts` e repositório local, incluindo recuperação de conteúdo inválido e falhas ao salvar. **Aceite:** regra de recuperação e política de erro ficam explícitas; o componente não grava diretamente.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF48 — Segregar dados e regras da inspeção de campo.** Avaliar exemplos de equipamentos/checklist hoje em `campo/domain/dados.ts`, separando definições de negócio de exemplos de infraestrutura. **Aceite:** dados demonstrativos não são importados como contrato de domínio por outras capacidades.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF49 — Preservar o fluxo de campo e agenda do técnico.** Revisar as páginas e seus hooks após as mudanças, mantendo seleção, etapas, conclusão e retorno à tarefa. **Aceite:** fechar/reabrir com o armazenamento atual conserva o conteúdo esperado; não alegar protocolo offline durável a partir dessa evidência.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.

## Etapa 8 — Equipamento e mecanismos compartilhados

- [x] **RF50 — Remover a ponte de equipamento.** Substituir os consumidores de `services/equipamentos/cadastro.ts` pelos contratos adequados e remover o arquivo após a última referência. **Aceite:** cadastro não passa a depender de checklist, ordens ou home para inicializar.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF51 — Revisar o cadastro e suas projeções.** Conferir `equipamentos/cadastro` e `equipamentos/historico`: identificação, validação, filtros encadeados, detalhes e calendário. **Aceite:** regras ficam em domínio/aplicação e DTOs em adaptadores; funcionalidades de Gleidson preservadas sem nova fonte de verdade.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF52 — Padronizar erros de aplicação e apresentação.** Revisar `lib/api.ts`, erros de versão e mensagens de gravação nos hooks. **Aceite:** conflito, erro de validação e indisponibilidade são distinguíveis; UI não interpreta regras pelo texto da mensagem nem usa coerções para esconder campos ausentes.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF53 — Revisar operações assíncronas.** Verificar leituras após desmontagem, respostas fora de ordem, salvamento repetido e fechamento de formulário durante envio. **Aceite:** estado de tela corresponde à operação vigente, conteúdo não é descartado e testes controlam promessas, sem sleeps arbitrários.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF54 — Revisar sessão, preferências e tema.** Conferir `acessos/sessao`, `configuracoes/preferencias` e `app/ThemeProvider.tsx`. **Aceite:** persistência usa adaptador coerente com o fluxo; tema, login de demonstração e redirecionamento por perfil continuam funcionando.
  Evidência: arquivos e resultados observados no [progresso da execução](progress.md); gate do estado parcial: 304 testes, tipagem, lint e build aprovados.
- [x] **RF55 — Auditar componentes compartilhados.** Revisar `components`, `lib`, formulários e hooks reutilizados. **Aceite:** UI compartilhada recebe dados/eventos claros; dependência específica é devolvida ao fluxo proprietário; nenhum `Utils` ou serviço genérico criado para esconder responsabilidades.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.

## Etapa 9 — CSS e preservação da interface

- [x] **RF56 — Mapear a cascata e o dono dos seletores.** Inventariar seletores de página em `styles/global.css`, `sistema.css`, `refinamentos.css`, `temas.css` e `padrao-operacional.css`. **Aceite:** cada regra tem dono e dependências de ordem documentadas antes do movimento.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF57 — Mover estilos de fluxo para o proprietário.** Transferir seletores específicos para `presentation/styles`, preservando especificidade e ordem de import. **Aceite:** home, equipamento, checklist, agenda e ordens não dependem de CSS de outra rota para funcionar.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF58 — Consolidar tokens e temas.** Revisar cores, espaçamentos, tipografia e regras claro/escuro, removendo valores duplicados somente quando representam a mesma intenção visual. **Aceite:** contraste e aparência da referência mantidos; sem substituição cega de todos os valores por tokens genéricos.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF59 — Revisar acessibilidade após extrações.** Conferir associação de labels, IDs únicos, regiões, abas, foco de modais e navegação por teclado. **Aceite:** abrir/fechar editor ou tratamento devolve foco adequado; estilos de foco e movimento reduzido preservados.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF60 — Comparar a interface com a referência.** Verificar desktop, tablet e largura de celular nos dois temas, incluindo listas vazias e mensagens de erro. **Aceite:** evidência visual identificada e regressões corrigidas; build e testes DOM não substituem esta tarefa.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.

## Etapa 10 — Fechamento antes dos commits

- [x] **RF61 — Auditar o diff e encerrar as pontes.** Conferir o inventário RF01 e procurar consumidores de caminhos antigos, imports cíclicos, helpers sem uso e tipos duplicados. **Aceite:** nenhuma ponte pendente desta refatoração sem motivo concreto e nenhum código removido com consumidor ativo.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF62 — Fechar os gates de código.** Executar `npm run lint`, `npm run typecheck`, testes de arquitetura e regressões dos fluxos alterados. **Aceite:** todos aprovados, sem ignorar falhas ou reduzir a fiscalização para obter verde.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF63 — Executar suíte completa e build.** Rodar `npm run test:run` e `npm run build` a partir de dependências reproduzíveis. **Aceite:** registrar versões, comandos, contagem real de testes e resultado; confirmar também as evidências de RF60.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF64 — Atualizar a documentação para o código real.** Rever `frontend/AGENTS.md`, `ARQUITETURA.md`, README, análises anteriores e guias dos fluxos. **Aceite:** árvore, responsabilidades, comandos e limitações correspondem ao estado final; links locais válidos.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF65 — Revisar escopo e proteção do trabalho da equipe.** Comparar rotas, dados, filtros e componentes com RF02/RF03 e registrar correspondência das funcionalidades de Jônathas e Gleidson. **Aceite:** nenhuma funcionalidade removida por confusão com código legado; lacunas funcionais fora de escopo registradas separadamente.
  Evidência de encerramento: [relatório final](final-report.md), incluindo arquivos, decisões de revisão e resultados efetivamente observados.
- [x] **RF66 — Criar os commits após a refatoração.** Somente depois de RF01–RF65 concluídos, preparar commits coerentes no repositório FLAPA, branch `feature-003`, com Contexto/Alterações/Validação. **Aceite:** revisar diff staged, excluir artefatos e dependências instaladas, confirmar integridade da árvore e informar hashes. Não fazer push sem solicitação.
  Evidência: commits de código `dacb0c9` e `a4b3f7b`, seguidos do commit de documentação de encerramento; sem push.

## Como registrar uma tarefa concluída

Para cada tarefa, acrescentar abaixo dela: arquivos afetados, decisão aplicada, comando/evidência de validação e eventual limitação. Revisões sem alteração precisam registrar o motivo técnico para manter a implementação. Uma tarefa bloqueada deve informar qual decisão ou dependência impede sua conclusão; não deve ser marcada como pronta.

## Ordem para iniciar

Executar RF01–RF04 primeiro. Depois RF05–RF16 preparam as fronteiras para migrar checklist e ordens sem retrabalho. RF17–RF35 atacam os serviços mistos e o hook mais carregado. A seguir vêm os consumidores dessas mudanças, a revisão visual e os gates finais. A execução e o encerramento dessa sequência estão registrados no relatório final.
