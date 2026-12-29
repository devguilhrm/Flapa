# Tarefas

Atualização da Feature 006: os refinamentos abaixo foram conciliados com as integrações da 005. Decisões vigentes de modos, ocultação, evidências, origem dos dados e validação estão na [união das features](../006-merge-features/integration-report.md). Números de validações antigas permanecem como evidência histórica.


- [x] Conferir algoritmos e exemplos do frontend e registrar decisão de fórmula.
- [x] Reproduzir ausência da rota de coleta com teste HTTP vermelho (403).
- [x] Implementar cálculo, coleta autorizada, fonte consultável e migration.
- [x] Acrescentar testes matemáticos, de replay, unicidade e integridade SQL.
- [x] Concluir verify, documentacao e revisao do diff.

`mvnw.cmd -o verify` em 09/12/2026: BUILD SUCCESS, codigo 0, 80 testes (54 rapidos e 26 integracoes), sem falhas/erros/ignorados. PostgreSQL comprovou constraints diferidas, unicidade e imutabilidade. Fase vermelha: rota de coleta retornava 403. Nenhuma alteracao no frontend externo.

## Filtro e interação do Pareto — 16/12/2026

- [x] Regressão antes da implementação: select Equipamento ou frota ausente; dois testes anteriores aprovados.
- [x] Select sincronizado com o estado do radar; restauração da frota completa e agrupamento por equipamento verificados.
- [x] Transições CSS usam tokens existentes e Anime.js preserva o desenho do gráfico; feedback tátil respeita movimento reduzido.
- [x] Typecheck, architecture:check (262 arquivos), build e diff --check aprovados.
- [x] Suíte completa: 61 arquivos e 365 testes aprovados. Radar isolado: 5 testes aprovados, incluindo feedback tátil/movimento reduzido.

Ambiente Windows/Node 26: npm run test:run inicialmente não resolveu setupFiles; execução pela API pública startVitest de vitest/node com setupFiles absoluto e NODE_OPTIONS=--no-experimental-webstorage aprovou a suíte. A opção evita o localStorage experimental do Node e preserva o jsdom. Não houve alteração da configuração do projeto para esse contorno. Sem inspeção visual em navegador nem validação tátil em aparelho físico nesta execução.

## Problema e Accordion do Pareto — 16/12/2026

- [x] Teste escrito e executado antes da implementação: ausência do select Problema reproduzida; cinco testes existentes aprovados.
- [x] Problema combina com equipamento e recalcula total/percentuais/tabela; limpeza restaura o equipamento e filtro sem ocorrências exibe mensagem própria.
- [x] Select extraído do popup de Equipamentos para componente compartilhado; estilos locais redundantes removidos.
- [x] Receita obtida por `npx --yes transitions-dev add accordion --dir <temporário>`; aplicada pela reutilização de Recolhivel, que já contém o CSS .t-acc e os tokens correspondentes. Nenhuma dependência nova no package.json.
- [x] Testes afetados: 29 aprovados (Radar, Equipamentos e feedback dos filtros). Build/typecheck, arquitetura (263 arquivos), formatação dos arquivos alterados e diff --check aprovados.

O problema filtra causas da amostra demonstrativa, sem atribuir relações por ID às perguntas do checklist. Não houve inspeção em navegador nem em aparelho físico nesta execução. As alterações anteriores do usuário permanecem fora deste trabalho.

Suíte completa após a alteração: 61 arquivos e 366 testes aprovados, com o mesmo contorno de setup absoluto e Web Storage experimental do Node documentado acima.

## Limpeza visual do radar — 16/12/2026

- [x] Arredondar resumos (16 px), card Pareto (20 px), selects (14 px) e agrupamento, preservando tokens dos temas.
- [x] Corrigir precedência do raio dos selects sobre a regra global; manter o ajuste restrito ao Pareto.
- [x] Remover título/explicação internos e legenda duplicados, encurtar descrições dos indicadores e separar filtros em grade responsiva.
- [x] Preservar cálculos, filtros, interação por teclado e Accordion; cobertura existente usada como regressão, sem testes novos para detalhes visuais.
- [x] Typecheck, build, arquitetura (263 arquivos), Prettier dos arquivos alterados e diff --check aprovados.

Sem inspeção visual em navegador nesta execução; a captura enviada orientou a simplificação. Contorno de execução do Vitest permanece o descrito acima.

Suíte completa de regressão: 61 arquivos, 366 testes aprovados após a limpeza visual.

## Equipamento em um único select — 16/12/2026

- [x] Regressão antes da implementação: select superior direto indisponível; teste atualizado exige exatamente um seletor de equipamento e a opção Todos os equipamentos.
- [x] Substituir botão/popup com select por FilterSelect direto no topo; retirar estado, refs, listeners e CSS sem consumidores.
- [x] Remover seletor/callback/opções de equipamento do Pareto; manter filtro de problema e recorte recebido da página.
- [x] Seis testes do radar aprovados: seleção, limpeza, sincronização, problema, teclado e feedback tátil com movimento reduzido.
- [x] Typecheck, build e arquitetura (263 arquivos) aprovados.

Sem inspeção visual em navegador nesta execução. Suíte executada com o contorno de setup absoluto e Web Storage experimental desativado já documentado.

Suíte completa: 61 arquivos, 366 testes aprovados. Formatação dos arquivos alterados e diff --check aprovados.
