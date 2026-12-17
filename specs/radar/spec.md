# Radar central de métricas

Contrato aceito no [ADR 003](../../docs/adr/003-radar-frontend-formulas.md), baseado nos cálculos do frontend Saga-senai.

- POST `/api/v1/indicators/radar/records`: maintenance:supervise, usuário ativo, acesso ao equipamento; UUID, equipmentId, period YYYY-MM, operatingHours, repairHours, resolvedFailures, sourceReference e causes (name/quantity).
- Horas finitas/não negativas; falhas inteiras/não negativas; causas positivas, únicas e com soma igual ao total. Gravação atômica; mesmo ID/conteúdo é replay; conteúdo diferente ou outro ID no mesmo equipamento/mês conflita.
- GET `/api/v1/indicators/radar`: orders:read, workFrontId histórico obrigatório, from/to mensais em [from,to), até 120 meses, equipmentId opcional e horizonHours >=0 (padrão 24).
- Retorna fórmula/basis/status, apuração central, amostra e sourceIds, total, série mensal incluindo lacunas, Pareto de causas/equipamentos e reliability. Sem base ou denominador, razões são null; exemplos locais não participam.
- GET `/records/{id}` recupera fonte e valores, revalidando frente histórica. Persistência preserva ator/horário e snapshots.
- Migrations comprovam unicidade, integridade do total das causas e imutabilidade no PostgreSQL.

## Filtro do Pareto no frontend

- No desktop, o agrupamento Causa/Equipamento fica à esquerda do filtro Problema, com ambos à direita do painel, com espaçamento de 12 px. Em telas pequenas, os controles ocupam a largura disponível e empilham quando necessário.

- Pessoa usuária: manutenção; decisão: identificar causas de falha de um equipamento ou da frota demonstrativa completa.
- Um único select de equipamento, visível no topo do panorama, oferece Todos os equipamentos e cada equipamento da amostra; mantém resumo, Pareto, série mensal e R(t) sincronizados. Não há popup com outro select nem seletor de equipamento no Pareto. O filtro Problema permanece no painel.
- Barras, percentuais, totais e tabela usam o mesmo recorte; agrupamento por causa/equipamento permanece disponível.
- Fonte local demonstrativa jan–jun/2026; Todos os equipamentos corresponde à amostra completa, sem agrupamentos de frota inventados.
- Controles seguem tokens dos temas, foco visível e alvo de 44 px; animações respeitam movimento reduzido. Feedback tátil breve em ponteiro coarse quando navigator.vibrate existe.
- Filtro Problema combina a causa registrada (Sistema hidráulico, Pneus, Freios, Elétrica, Arrefecimento e Transmissão) com o equipamento antes da agregação. Todos os problemas limpa somente esse critério. O resumo geral e a confiabilidade continuam usando todas as causas do equipamento, pois a amostra de horas não está discriminada por problema.
- As causas da amostra permitem o recorte por sistemas inspecionados, mas não possuem vínculo por ID com perguntas/respostas do checklist. Não apresentar esses dados demonstrativos como respostas reais de checklist.
- Combinação sem ocorrências mostra estado vazio e total zero, sem afirmar concentração de 80%. As opções permanecem disponíveis para mudar o recorte.
- Select compartilhado com o popup de Equipamentos preserva sua aparência (46 px, raio 12 px, tokens de superfície/texto/foco). Ver valores do gráfico usa Accordion expand de Transitions.dev pelo componente Recolhivel existente, com teclado, Escape, aria-expanded e painel fechado inert.
- Ajuste visual solicitado: no Pareto, card com raio 20 px, selects com raio 14 px/altura 48 px e agrupamento arredondado; estilo local prevalece sobre o raio global de select. Resumos do radar usam raio 16 px. Cabeçalho curto, total do recorte, filtros em grade responsiva e legenda única reduzem repetições; a concentração de 80% permanece no rodapé. Não altera cálculos ou filtros.

- Pareto possui calendário Mês/Semana/Ano, período anterior/próximo e Hoje; intervalo inclusivo combina equipamento e problema antes da agregação. Inicia no ano de 2026 para apresentar a amostra. Datas fictícias identificadas distribuem as 100 falhas demonstrativas entre janeiro e junho; não representam registros operacionais. Total, barras, acumulado e tabela compartilham o intervalo; período sem dados mostra zero e estado vazio.

- Revisão visual: calendário e filtros do Pareto compartilham uma barra flexível, sem linha vazia reservada. Causa/Equipamento permanece antes de Problema; em telas estreitas os controles quebram conforme o espaço. Período aparece uma vez na navegação. Notas demonstrativas permanecem visíveis; resumo compacto e sombras reduzidas priorizam valores e gráficos.

- Simetria dos filtros: grade com duas colunas iguais e duas linhas de 48 px, com espaços de 12 px. Modo e agrupamento alinham na primeira linha; navegação e problema na segunda. Rótulo Problema permanece acessível, sem deslocar o select. Abaixo de 640 px, as colunas empilham.

- Controles do Pareto usam formato arredondado: raio externo de 24 px e opções/indicador interno de 20 px, preservando altura e grade simétrica.
