# Tarefas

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
