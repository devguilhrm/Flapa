# Tarefas — Feature 006

## Correção da consulta demonstrativa de campo

### Continuidade após a conclusão

- [x] Reproduzir ausência de Nova inspeção em dois testes de comportamento, antes da implementação.
- [x] Acrescentar ação de próxima inspeção, checklist limpo, UUID/código próprios e arquivo atômico da confirmação anterior; conservar formato legado.
- [x] Recuperar cada confirmação por ID em leitura e manter todas na consulta administrativa e na Visão geral.
- [x] Regressões afetadas: 49 testes em 10 arquivos aprovados, incluindo múltiplas inspeções, falha de armazenamento, aba antiga, contexto local e contagens da Visão geral.
- [x] Build (com tipos) e lint (formatação/arquitetura: 400 arquivos) aprovados.
- [x] Suíte completa de continuidade: 588 testes aprovados em 113 arquivos, sem pulados, em 144,57 s. Mesma limitação de ambiente Node v20.18.1 registrada abaixo; alvo Node 22 não revalidado.
- [ ] Conferir visualmente a ação no navegador: indisponível neste ambiente; o host de acesso ao navegador não respondeu e não há Chromium/Chrome local para automação. Não declarar homologação visual a partir de jsdom/build.

### Evidência anterior da consulta

- [x] Registrar aceites e reproduzir ausência após salvar e confirmar: duas regressões falharam por registro ausente, duas negativas passaram.
- [x] Projetar o estado local na consulta administrativa, conservar equipamento/frente e permitir retomada sem duplicar armazenamento.
- [x] Demonstrar salvamento/retomada, confirmação, troca técnico→administrador, remontagem sem duplicidade e exclusão das etapas de seleção/preparação: quatro testes aprovados.
- [x] `npm run build` (inclui `typecheck`), `npm run lint` (formatação e 400 arquivos na arquitetura) e `npm run test:run`: 582 testes aprovados em 112 arquivos, sem testes pulados, em 145,77 s.

Validação desta correção executada com Node v20.18.1 disponível no ambiente; Node 22
continua sendo o alvo do projeto e não foi revalidado aqui. Os testes de interface usam
React Testing Library/jsdom; não houve homologação manual em navegador nem execução
de backend/PostgreSQL, pois a alteração se limita à consulta demonstrativa local.

Estados marcados conforme evidências observadas, sem tratar compilação como homologação integrada. Atualizado durante a execução; resultado final em `integration-report.md`.

- [x] Comparar branches, preservar lock preexistente e identificar base de conteúdo.
- [x] Iniciar merge sem commit automático; separar refinamentos reais dos conflitos de histórico.
- [x] Demonstrar e corrigir isolamento da ocultação e preservação de evidências ao limpar condição (3 regressões vermelhas, depois verdes).
- [x] Demonstrar e corrigir salvamento explícito integrado e restauração de ocultações após remontagem (2 regressões vermelhas, depois verdes).

## Os 11 conflitos reais e suas dependências

A comparação por conteúdo usa `1cd7a3d`/`fb144d0`, snapshots idênticos. Os conflitos artificiais do merge Git bruto não representam mudanças adicionais a escolher. Os caminhos abaixo são relativos a `frontend/`.

- [x] **C01 — `src/app/App.test.tsx`:** conservar modo demonstrativo explícito, rotas/permissões e 18 cenários da 005; incorporar teste de início no topo e espera pelo carregamento lazy da 004. Dependências: `App.tsx`, `layout/usePageScrollReset.ts` e seu teste. Evidência: 18 testes de App aprovados na primeira suíte completa.
- [x] **C02 — `src/modules/equipamentos/cadastro/presentation/components/filtros/FiltrosEquipamentos.tsx`:** aplicar `FilterSelect` da 004 preservando valores UUID, nomes e relações de fabricante/categoria/modelo vindos das referências centrais da 005. Dependências: `components/forms/FilterSelect.tsx` (opções com valor/rótulo), CSS local e `cadastro-http`. Evidência: tipagem/build e seis testes de cadastro central aprovados, inclusive referências UUID, consulta e erro de gravação.
- [x] **C03 — `src/modules/inspecoes/agenda/presentation/components/CardAgenda.tsx`:** mover SwipeRow para UI compartilhada e incorporar ações por clique/teclado com gesto desativado; manter Cancelar com confirmação, versão/motivo e `dismiss: false` no integrado. Excluir permanece ação demonstrativa. Dependências: `components/interaction/SwipeRow.tsx/.css`, teste da confirmação da 005 e testes de teclado da 004. Evidência: testes afetados da agenda e SwipeRow aprovados.
- [x] **C04 — `src/modules/inspecoes/registros/presentation/components/PainelNaoConformidades.tsx`:** cards, resumos e detalhes da 004 com `TratamentoCentral` da 005 no modo integrado; formulário demonstrativo separado. Preservar carregamento/erro central e filtros na URL. Dependências: `ResumoNaoConformidades`, `DetalhesRegistro`, `RegistroDeslizavel`, `FiltrosConsulta`, hook e tratamento central. Evidência: teste integrado de decisão com ciclo/versão e erro 409 aprovado; testes demonstrativos de verificação independente e encaminhamento aprovados.
- [x] **C05 — `src/modules/inspecoes/registros/presentation/components/PainelOcorrencias.tsx`:** combinar filtros e resumo da 004 com projeção central por resposta da 005, estados de consulta e navegação para NC/OS. Dependências: hook, `useOcorrenciasCentrais`, `FiltrosConsulta`, `UltimasOcorrencias` e E2E `scheduling-flow.mjs`. Componentes/contratos e E2E operacional aprovados. Seletores foram conciliados para searchbox e para o grupo Resultados de inspeções (os cinco resumos também usam article). Foram preservadas as exigências de exatamente uma OS, link/UUID, valor/URL/origem e recarga. Os dois MvpBrowserE2E passaram juntos em 29/12/2026, sem falhas/erros/skips.
- [x] **C06 — `src/modules/inspecoes/registros/presentation/components/RegistrosInspecoes.tsx`:** aplicar panorama/filtros/resultados, detalhes e gesto da 004; conservar Abrir inspeção por UUID, cancelamento central, revisão, motivo, ordenação, carregamento/erro/retry. Gesto usa Em aberto no integrado e Aguardando validação no demo. Dependências: hook, `RegistroDeslizavel`, `FiltrosConsulta`, consulta central e cancelamento da OS. Criticidade de OS não é oferecida no integrado porque esse endpoint não suporta tal filtro. Evidência: testes da consulta central/cancelamento e filtros/gestos demonstrativos aprovados.
- [x] **C07 — `src/modules/inspecoes/registros/presentation/components/UltimasOcorrencias.tsx`:** detalhes/ícones da 004 adaptados à projeção `OcorrenciaInspecao` da 005; preservar SEM_NC/NAO_CLASSIFICADA, UUIDs, agendamento central e slot de ação da Home. Dependências: `domain/ocorrencia.ts`, `DetalhesRegistro`, formulário de agenda e consumidores da Home. Evidência: tipagem/build, testes de Home e de ocorrências centrais aprovados.
- [x] **C08 — `src/modules/inspecoes/registros/presentation/hooks/useInspecoes.ts`:** conservar HTTP/AbortSignal, filtros centrais na URL, retry, atualização após gravação e navegação da 005; adaptar props de filtros da 004 e ocultação reversível. Totais centrais não mudam ao ocultar. Dependências: `consultar-central`, tratamento/ocorrências centrais, `domain/filtros`, aplicação de ocultação, adaptador sessionStorage por ator/frente/modo e limpeza no logout. Evidência: sete testes centrais aprovados (incluindo critérios NC enviados à API e erro/retry sem exemplos), regressões de isolamento/restauração e E2E real aprovados.
- [x] **C09 — `src/modules/inspecoes/registros/presentation/pages/InspecoesPagina.tsx`:** incorporar gesto de seções da 004 e manter AgendaEquipeCentral/controle por perfil da 005. Ocultar é explicado como preferência da sessão, com desfazer e restauração após remontagem; nenhum DELETE é enviado. Dependências: hook, painéis, `AbasDeslizantes`, `CardResize` e agenda central. Evidência: 26 testes da página aprovados, incluindo gestos, teclado, erro de armazenamento e restauração. Revisão visual concluída: abas legíveis em 320 px, alvo de Mostrar ações visível/clicável e gestos reais aprovados nas 24 combinações tela/largura.
- [x] **C10 — `src/modules/inspecoes/registros/tests/InspecoesPagina.test.tsx`:** unir preparação explícita do modo demo da 005 com scroll/gestos/interações da 004. Adaptar rótulos para Ocultar/Desfazer ocultação e exigir total preservado e recuperação após remontagem; manter negativas e falhas de persistência. Dependências: C05–C09 e nova semântica contextual. Evidência: 26 testes aprovados; nenhuma assertiva de persistência/erro retirada para acomodar regressão.
- [x] **C11 — `vite.config.ts`:** combinar setup absoluto da 004 com função por modo, proxy `/api`, `API_PROXY_TARGET`, Host preservado e plugin do shell offline da 005. Dependências: package/lock (`@types/node`, engines Node 22), teste do config e config histórica de validação delegando ao config principal. Evidência: instalação pelo lock, tipagem/build, teste de config e roteiro real de notificações aprovados.

## Validação e fechamento

- [x] Tipagem e build após conciliação inicial.
- [x] Arquitetura frontend: 399 arquivos fiscalizados, sem violações.
- [x] Backend completo: 60 Surefire + 100 Failsafe, zero falhas/erros/skips.
- [x] Reexecução afetada: 38 testes em quatro arquivos aprovados.
- [x] Suíte web completa final: 577/577 em 111 arquivos, sem skips; execução isolada em 100,95 s. Tipagem/build finais e lint/arquitetura aprovados (399 arquivos). Falhas iniciais e transientes estão discriminadas no relatório.
- [x] Repetir os dois E2Es juntos: 2 aprovados, zero falhas/erros/skips; Maven BUILD SUCCESS, 2 min 31 s. Agenda, execução, PDF/retificação, NC/ciclos/liberação, 105 equipamentos, Kafka, configuração e offline com reinício/ACK perdido preservados.
- [x] Conferir responsividade em 320/390/768/1024/1280/1440, teclado, filtros, gestos, temas e navegação com Chromium: 24 verificações, sem overflow do documento; tema escuro e interações aprovados, sem erros de página. Movimento normal/reduzido e tema escuro aprovados. Contraste da ajuda escura: regressão reproduzida em 2,25:1 e corrigida para 8,32:1 (mínimo exigido pelo teste: 4,5:1).
- [x] Revisar diff, documentação e ausência de auxiliares sem consumidores; registrar quatro commits locais por responsabilidade, sem push/PR. O merge possui como pais 1444b70 e 8952ec7; Java/migrations permanecem idênticos à base da 005.
