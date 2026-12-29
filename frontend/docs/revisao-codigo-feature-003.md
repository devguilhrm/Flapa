# Revisão do frontend e correspondência com o backend

Este documento registra a incorporação inicial. A estrutura foi alterada na refatoração posterior; consulte o [progresso da execução](../../specs/frontend-refactoring/progress.md) para o estado atual e as tarefas ainda abertas.

Revisão de 10/12/2026. Código incorporado ao repositório FLAPA na branch `feature-003`, após limpeza. O frontend tem build próprio, mas usa o Git da raiz. Não há submódulo nem histórico Git do Saga incorporado. O backend permanece sem alterações de produção nesta entrega.

## Princípios analisados

Foram lidos `AGENTS.md`, `docs/architecture.md`, `docs/project-structure.md` e o `pom.xml` do backend, além das instruções e consumidores do frontend. A estrutura Java organiza capacidades em módulos e protege domínio/aplicação de frameworks. As mesmas responsabilidades se aplicam ao React, com ferramentas e pontos de entrada diferentes.

| Pressuposto do backend | Aplicação no frontend | Situação e limite |
| --- | --- | --- |
| Módulos por capacidade de negócio | `modules/<área>/<fluxo>` | Já usado em equipamento, checklist, agenda, campo, indicadores, sessão e preferências. `features` e `services` ainda têm consumidores legados. |
| Domínio independente | Tipos, fórmulas e regras em `domain`, sem React ou navegador | Verificação automática de imports e acesso direto ao navegador em todos os arquivos de `domain` e `application` de `modules`. |
| Aplicação coordena portas | Casos de uso recebem repositórios ou fontes tipadas | A visão geral passou a usar `FonteHome` e `consolidarHome`; as consultas podem ser exercitadas sem ler `localStorage` na aplicação. |
| Adaptadores traduzem I/O | HTTP e armazenamento em `infrastructure` | Leitura de rascunhos da visão geral em `criarFonteHomeLocal`. Serviços globais restantes ainda não representam uma migração concluída. |
| Composição conecta implementações | `app/composicao` | Instancia a fonte local da visão geral e injeta a leitura de campo. Não é local para novas regras de negócio. |
| Contratos claros e fonte única de tipos | Tipos compartilhados com proprietário definido | Modelo de checklist pertence a `preenchimento/domain`. Caminho antigo apenas reexporta. Tipos de NC saíram do serviço de persistência. |
| Responsabilidades coesas | Página compõe seções; hook coordena estado | Página de ordens dividida em `RegistrosInspecoes`, `PainelOcorrencias` e `PainelNaoConformidades`. Campos, estilos e callbacks existentes foram conservados. |
| Sem abstração por convenção | Interfaces para fronteiras reais | `FonteHome` permite substituir leitura de navegador. Não foram criadas interfaces para todo componente ou hook. |
| Testes comportamentais | Regras, persistência local e interação de tela | Regressão de busca/listagem e filtros executada antes da restauração; testes existentes de equipamento, checklist, agenda e radar preservados. |
| Integridade e autorização centrais | Backend decide acesso e invariantes | Login demonstrativo e filtros de tela não implementam autorização real. Esta limpeza não conclui integração HTTP ou offline durável. |
| Qualidade verificável | Formatação, tipagem, testes e regras de camada | Prettier fixado, `.editorconfig`, `npm run lint`, verificação arquitetural e workflow de CI. |

## Mudanças concretas

- Formatação de TypeScript, TSX e CSS em `src`, com indentação de dois espaços, linhas LF, quebra de JSX e propriedades legíveis. CSS manteve ordem, seletores e valores; não houve redesign.
- Reposição de `src/data/inspecoes.ts` e `checklists.ts`, que estavam em `components/data` apesar dos imports existentes.
- Remoção de propriedades duplicadas do tipo `Equipamento` e de declarações concorrentes dos tipos de checklist. `grupo_id` é mantido no contrato central do checklist.
- Visão geral separada em `domain/dados.ts`, `datas.ts`, `respostas.ts`, `calcular.ts`, `domain/contratos.ts`, `application/consolidar.ts` e `infrastructure/fonte-local.ts`. `features/home/homeDados.ts` mantém o contrato dos consumidores atuais como ponte de migração.
- Tipos de ocorrências em `modules/inspecoes/ocorrencias/domain/dados.ts`; o serviço legado reexporta o contrato para compatibilidade.
- Página de ordens dividida por seções reais da interface, sem criar um arquivo por elemento visual.
- Lista de inspeções com busca e filtro de situação recuperada da versão anterior ao commit `1495862`, combinada com a agenda e as abas atuais. Rascunhos continuam excluídos dessa consulta administrativa, como na versão recuperada.
- Teste de tratamento atualizado para abrir a aba de últimas ocorrências antes de selecionar uma NC, acompanhando a navegação atual.

## Preservação do trabalho da equipe

A base é `16637ebc1b6db6bc2b3ee4e33bad27a5fa4a0453` de `style/melhorias-visuais`. Foram mantidos os recursos de equipamentos e checklist incorporados por Gleidson. Os commits de Jônathas `40eb3f7`, `d53665c`, `e32c873`, `9ad40d6`, `34a7677` e `39c7070` continuam representados nas abas, filtros de ocorrências e seletores de período da agenda e das ocorrências.

O histórico mostrou que o próprio commit `1495862`, de Jônathas, removeu a lista antiga de inspeções. A recuperação da lista solicitada usa o conteúdo anterior a esse commit; ela não deve ser atribuída como uma nova implementação dele. As melhorias posteriores de ocorrências permanecem na página.

## Alcance da verificação arquitetural

`scripts/check-architecture.mjs` lê a árvore sintática TypeScript de todos os arquivos de domínio e aplicação em `modules`. Rejeita imports externos, dependências de apresentação, infraestrutura, composição, serviços e features; domínio também não pode importar aplicação. Rejeita JSX e referências diretas a `window`, `document`, `localStorage`, `sessionStorage` ou `fetch` nesse núcleo.

Essa verificação não é um analisador de ciclos completo nem prova autorização, correção funcional ou ausência de efeitos indiretos. Ela fiscaliza uma fronteira específica. Não há alegação de que o frontend inteiro já obedece à arquitetura modular somente porque esse comando passa.

## Pendências arquiteturais identificadas

1. `services/checklists/` ainda reúne HTTP, dados demonstrativos e rascunhos locais; `infrastructure/compatibilidade.ts` reexporta esses serviços. Migrar os consumidores por fluxo, preservando chaves locais e contratos HTTP, antes de remover as pontes.
2. `services/inspecoes/` ainda usa a composição central para registrar histórico. Essa dependência deve virar uma porta injetada; apenas mover o serviço de pasta não resolve o acoplamento.
3. `useInspecoes` ainda calcula filtragens de NC e constrói eventos de tratamento. Extrair regras para domínio e comandos para aplicação antes de expandir as operações de NC. O backend deve continuar sendo a autoridade do tratamento.
4. `features/home` mantém apresentação e pontes de import. A nova consolidação e os cálculos já estão em módulos; outros hooks da tela ainda consultam armazenamento e composições específicas.
5. CSS global ainda contém seletores de páginas e sobrescritas entre temas. A formatação não altera essa dependência de ordem; reduzir essas regras exige revisão visual por tela.
6. Tipos legados de inspeção continuam em `models/inspecoesModel.ts`, usados por consumidores novos e antigos. Migrar o contrato e seus adaptadores juntos, sem criar um segundo modelo divergente.
7. API ainda aponta para o proxy herdado na porta 8000, login é demonstrativo e dados locais continuam ativos. Homologação com o backend FLAPA e protocolo offline são trabalhos funcionais separados desta limpeza.

## Evidências observadas

- `npm run typecheck`: aprovado.
- `npm run lint`: formatação e fronteiras do núcleo aprovadas.
- `npm run test:run -- --reporter=dot`: 47 arquivos, 280 testes aprovados.
- `npm run build`: aprovado; 6.819 módulos transformados e bundle gerado.

Os testes usaram Node 18.18.1 local. O CI está configurado para Node 22, evitando o aviso de engine da dependência transitiva que exige Node 20 ou 22+. A execução remota do workflow ainda não foi observada. Não houve homologação visual em navegador nem integração real com o backend nesta revisão.
