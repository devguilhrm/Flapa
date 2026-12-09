# Tarefas

- [x] Conferir algoritmos e exemplos do frontend e registrar decisão de fórmula.
- [x] Reproduzir ausência da rota de coleta com teste HTTP vermelho (403).
- [x] Implementar cálculo, coleta autorizada, fonte consultável e migration.
- [x] Acrescentar testes matemáticos, de replay, unicidade e integridade SQL.
- [x] Concluir verify, documentacao e revisao do diff.

`mvnw.cmd -o verify` em 09/12/2026: BUILD SUCCESS, codigo 0, 80 testes (54 rapidos e 26 integracoes), sem falhas/erros/ignorados. PostgreSQL comprovou constraints diferidas, unicidade e imutabilidade. Fase vermelha: rota de coleta retornava 403. Nenhuma alteracao no frontend externo.
