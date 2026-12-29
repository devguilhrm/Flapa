# Radar central de métricas

## Navegação mensal da confiabilidade

- Nas barras de confiabilidade e Pareto, as setas ocupam colunas fixas de 44 px e o rótulo central tem espaço reservado, sem deslocamento ao trocar mês ou grupo. Nomes longos no Pareto usam reticências. Em telas de até 640 px, os detalhes ficam sempre abaixo da navegação para evitar quebra de linha variável.

- A barra abaixo de Evolução mensal inicia visível com o último mês disponível, falhas resolvidas e horas de operação/reparo do equipamento selecionado.
- Mês anterior e Próximo mês percorrem a série disponível e ficam desabilitados nos limites. Selecionar um mês no gráfico atualiza a mesma barra; a tabela destaca o mês da barra.
- As setas também posicionam a guia vertical e o ponto destacado no mês correspondente, exibindo o tooltip do indicador selecionado com seus valores. O tooltip permanece visível após o clique, sem exigir passar o mouse pela curva.
- Trocar equipamento preserva o mês quando disponível, recalculando seus valores; caso contrário, apresenta o último mês disponível. Série vazia não apresenta detalhes mensais.

Contrato aceito no [ADR 003](../../docs/adr/003-radar-frontend-formulas.md), baseado nos cálculos do frontend Saga-senai.

- POST `/api/v1/indicators/radar/records`: maintenance:supervise, usuário ativo, acesso ao equipamento; UUID, equipmentId, period YYYY-MM, operatingHours, repairHours, resolvedFailures, sourceReference e causes (name/quantity).
- Horas finitas/não negativas; falhas inteiras/não negativas; causas positivas, únicas e com soma igual ao total. Gravação atômica; mesmo ID/conteúdo é replay; conteúdo diferente ou outro ID no mesmo equipamento/mês conflita.
- GET `/api/v1/indicators/radar`: orders:read, workFrontId histórico obrigatório, from/to mensais em [from,to), até 120 meses, equipmentId opcional e horizonHours >=0 (padrão 24).
- Retorna fórmula/basis/status, apuração central, amostra e sourceIds, total, série mensal incluindo lacunas, Pareto de causas/equipamentos e reliability. Sem base ou denominador, razões são null; exemplos locais não participam.
- GET `/records/{id}` recupera fonte e valores, revalidando frente histórica. Persistência preserva ator/horário e snapshots.
- Migrations comprovam unicidade, integridade do total das causas e imutabilidade no PostgreSQL.

## Filtro do Pareto no frontend

- A barra sob o Pareto inicia no primeiro grupo do recorte. Grupo anterior e Próximo grupo percorrem as barras na ordem do gráfico, mantendo nome, falhas, acumulado, seleção da tabela e tooltip sincronizados. A inspeção destaca o ponto acumulado e sua guia vertical. Os botões desabilitam nos limites; com um único grupo ambos ficam desabilitados, e sem dados a barra não aparece. Clicar diretamente numa barra define o ponto de partida da navegação. Filtros e calendário continuam definindo o recorte.

- No desktop, os controles ficam em uma linha: data, Causa, Equipamento, Problema e Equipamentos. Data ocupa 248 px, agrupamento 184 px e os dois selects dividem igualmente o restante, com espaçamento de 12 px e altura de 48 px. Em tablet são duas colunas e em celular uma coluna, preservando a ordem visual e de teclado.

- Pessoa usuária: manutenção; decisão: identificar causas de falha de um equipamento ou da frota demonstrativa completa.
- Pareto, Evolução mensal e Confiabilidade R(t) oferecem selects de equipamento visíveis com Todos os equipamentos e cada equipamento da amostra. Alterar qualquer um sincroniza os três seletores, resumo, Pareto, série mensal e R(t). O filtro Problema fica antes do equipamento no Pareto. O mês e o problema do Pareto são preservados ao trocar o equipamento.
- Os três selects de equipamento possuem pesquisa dentro da lista, com foco automático ao abrir. A pesquisa encontra trechos do nome sem diferenciar maiúsculas ou acentos; preserva Todos os equipamentos e informa quando não encontra nomes. Setas percorrem os resultados, Enter seleciona e Escape fecha devolvendo o foco. Reabrir limpa a pesquisa; pesquisar não altera o equipamento até selecionar uma opção.
- O select Problema do Pareto também oferece pesquisa por trecho do nome sem diferenciar maiúsculas ou acentos, preservando Todos os problemas. Selecionar o resultado aplica o problema ao Pareto; resumo, evolução mensal e R(t) continuam usando todas as causas do equipamento, pois as horas não estão discriminadas por problema.
- Barras, percentuais, totais e tabela usam o mesmo recorte; agrupamento por causa/equipamento permanece disponível.
- Fonte local demonstrativa jan–jun/2026; Todos os equipamentos corresponde à amostra completa, sem agrupamentos de frota inventados.
- Controles seguem tokens dos temas, foco visível e alvo de 44 px; animações respeitam movimento reduzido. Feedback tátil breve em ponteiro coarse quando navigator.vibrate existe.
- Filtro Problema combina a causa registrada (Sistema hidráulico, Pneus, Freios, Elétrica, Arrefecimento e Transmissão) com o equipamento antes da agregação. Todos os problemas limpa somente esse critério. O resumo geral e a confiabilidade continuam usando todas as causas do equipamento, pois a amostra de horas não está discriminada por problema.
- As causas da amostra permitem o recorte por sistemas inspecionados, mas não possuem vínculo por ID com perguntas/respostas do checklist. Não apresentar esses dados demonstrativos como respostas reais de checklist.
- Combinação sem ocorrências mostra estado vazio e total zero, sem afirmar concentração de 80%. As opções permanecem disponíveis para mudar o recorte.
- Seletores do radar usam AccordionSelect compartilhado, com altura de 48 px, raio de 24 px e tokens de superfície/texto/foco. O popup da página Equipamentos mantém seu seletor próprio. Ver valores do gráfico usa Accordion expand de Transitions.dev pelo componente Recolhivel existente, com teclado, Escape, aria-expanded e painel fechado inert.
- Ajuste visual solicitado: no Pareto, card com raio 20 px, selects com raio 14 px/altura 48 px e agrupamento arredondado; estilo local prevalece sobre o raio global de select. Resumos do radar usam raio 16 px. Cabeçalho curto, total do recorte, filtros em grade responsiva e legenda única reduzem repetições; a concentração de 80% fica dentro da barra de navegação dos grupos. Não altera cálculos ou filtros.

- Pareto possui navegação mensal com seta anterior, mês por extenso/ano e seta seguinte, sem abas de período ou Hoje. Inicia em janeiro de 2026, início da amostra demonstrativa. O mês inteiro combina equipamento e problema antes da agregação. A passagem dezembro/janeiro atualiza também o ano. Datas fictícias distribuem as 100 falhas demonstrativas entre janeiro e junho; não representam registros operacionais. Total, barras, acumulado e tabela compartilham o mês; mês sem dados mostra zero e estado vazio.

- Revisão visual: calendário e filtros do Pareto compartilham uma barra responsiva, sem linha vazia reservada. Problema precede o select de Equipamento; em telas estreitas os controles empilham. Período aparece uma vez na navegação. Origem demonstrativa permanece em Sobre o Pareto; resumo compacto e sombras reduzidas priorizam valores e gráficos.

- Simetria dos filtros: grade com duas colunas iguais e duas linhas de 48 px, com espaços de 12 px. Modo e problema alinham na primeira linha; navegação e agrupamento na segunda. Rótulo Problema permanece acessível, sem deslocar o select. Abaixo de 640 px, as colunas empilham.

- Controles do Pareto usam formato arredondado: raio externo de 24 px e opções/indicador interno de 20 px, preservando altura e grade simétrica.
- Navegação mensal usa botões de 44 × 48 px com borda fina e raio de 12 px, mês/ano central com fonte de 14 px e cores dos temas existentes.
- Sobre o Pareto esclarece que 80% é uma referência do princípio de Pareto, não uma média; o acumulado soma a participação dos grupos no total do recorte.

## Informações complementares recolhidas

- Revisão de formatação: manter exatamente os blocos, sua ordem, filtros e cálculos. Consolidar regras CSS repetidas e formatação dos arquivos da página; toque/clique remove o realce nativo e o contorno de foco por ponteiro, enquanto qualquer interação por teclado restaura o foco acessível. O backup local citado na 004 é evidência histórica e não acompanha a 006. O script de restauração dependia desse snapshot ausente e não foi incorporado. A recuperação do código usa o histórico Git.

- Arraste de R(t): toque e mouse atualizam a inspeção no máximo uma vez por frame, usando a última posição recebida; soltar preserva o valor final. Geometria estática das curvas só é recalculada ao mudar MTBF/horizonte. Captura do ponteiro mantém o gesto ao sair do gráfico, cancelamento/desmontagem limpa frames pendentes e teclado continua imediato. Rolagem vertical permanece disponível.

- Radar usa largura de 100%, limitada a 1120 px e centralizada, igual à página de Equipamentos.
- Os quatro cards do resumo ficam sobre uma superfície cinza-clara compartilhada (`--mt-suave`), com borda, raio de 20 px e preenchimento de 16 px, seguindo a referência dos resumos de inspeções e os tokens do tema escuro.
- Cards do resumo usam sombra suave para destacar sua superfície sobre o fundo cinza.
- Confiabilidade: trocar a série destacada interpola espessura, pontos e preenchimento; tooltip acompanha a posição com os tokens de hover. Valores do indicador selecionado e detalhes de cada mês entram com deslocamento de 4 px e opacidade de 0,75 a 1, sem reiniciar o desenho das curvas. Movimento reduzido remove essas transições e entradas.
- Resumo colorido, indicadores MTBF/MTTR/disponibilidade e cards R(t) usam relevo com luz superior e sombra inferior. Hover com mouse inclina discretamente (2°/−1°), eleva 3 px e amplia 1,01; toque não aplica hover persistente. Movimento reduzido remove transformações e transições. O modo escuro usa superfícies azul-escuras, sombras próprias, cores de destaque claras e preserva a faixa do indicador selecionado e as bordas semânticas de R(t).
- Equipamento no topo usa o mesmo seletor Accordion de Problema, com rótulo visível, opção Todos os equipamentos e seleção sincronizada com resumo, Pareto, série mensal e R(t). Ambos compartilham o componente de apresentação, teclado e tokens.
- O limite de largura aplica-se dentro do contêiner de transição da rota; a página não é filha direta de `.content`.

- Cabeçalho introdutório removido por solicitação: a página inicia no recorte de equipamentos e indicadores, sem o bloco Gestão / Indicadores, título Radar de métricas, descrição e nota do cabeçalho. A origem demonstrativa continua nos painéis e nas informações complementares.

- Transições: aplicar ou limpar filtros prepara a animação antes da pintura do navegador, sem mostrar o gráfico final e apagá-lo em seguida. Após a primeira entrada na tela, alterações não aguardam um novo IntersectionObserver. Movimento reduzido mostra diretamente o resultado.
- Período, Hoje e Problema no Pareto usam Inter, 13 px e peso 500, mantendo dimensões e alinhamento dos controles.
- Navegação do período limita a coluna de datas a 220 px para reduzir o espaço lateral vazio; setas usam 24 px, preservando botões de 44 × 48 px e o tamanho do botão Hoje.
- O seletor Problema não mostra o realce retangular nativo de toque/clique. Navegação por teclado preserva o foco visível.
- Problema usa menu personalizado com Accordion expand do snippet oficial `frontend/transitions/accordion.md`: altura 0fr/1fr, opacidade, blur e seta com tokens `--acc-*`. Abre por clique/teclado, permite setas/Home/End/busca por texto e confirmação, fecha por Escape, Tab, seleção e clique externo; opções fechadas ficam inert. Movimento reduzido desativa transições. Os demais selects permanecem iguais.

- Manutenção consulta valores, filtros e gráficos na mesma estrutura e ordem existentes.
- Fórmulas, origem detalhada e interpretação iniciam recolhidas, com botões próximos aos títulos. Escape fecha e devolve o foco; conteúdo fechado permanece inert.
- Identificação demonstrativa, recorte, legendas, validações e estados vazios continuam visíveis. Tabelas mantêm os controles existentes; cálculos e sincronização dos filtros são preservados.
- Ajuste de densidade: título e botão compartilham a primeira linha; o conteúdo expandido ocupa toda a largura abaixo dos dois, sem coluna vazia sob o título. Filtros e totais alinham no topo; em celular, título e botão empilham. Não reservar espaço para explicações fechadas.
- Em R(t), a ajuda expandida ocupa também a coluna abaixo de Filtrar análise, usando toda a largura do card. O filtro continua no topo à direita no desktop e empilha no celular.

Validação em 17/12/2026: regressão falhou pela ausência dos botões antes da implementação e passou após a alteração. Suíte frontend: 61 arquivos e 368 testes aprovados com `npm run test:run -- --config vitest.validation.config.mts` e `NODE_OPTIONS=--no-experimental-webstorage` (Node 26). `npm run build` e `npm run architecture:check` aprovados. Revisão visual em navegador não executada neste ambiente.

Revisão final em 17/12/2026: 64 arquivos e 375 testes aprovados com a mesma configuração; build/typecheck e arquitetura aprovados. Prettier executado nos componentes, seletores, estilos e testes da página. Estrutura JSX dos cinco componentes principais comparada ao snapshot e preservada. Backup validado por SHA-256 nos 484 arquivos e restauração simulada com `-WhatIf`. O foco por ponteiro/teclado possui regressão; revisão visual em navegador e medição em celular real permanecem pendentes.

## Simplificação visual dos filtros

- A concentração de ao menos 80% fica dentro da barra abaixo do Pareto, entre a navegação do grupo e os detalhes do grupo selecionado. Não há linha de resumo repetida fora da barra. Em celular, os três conteúdos empilham.

- O panorama dos quatro indicadores fica em um card branco de largura igual aos demais painéis. O painel cinza permanece dentro dele, recuado por 16 a 26 px para criar contraste entre as superfícies; no tema escuro, usa as superfícies equivalentes do tema.

- Pareto, MTBF/MTTR/disponibilidade e Confiabilidade R(t) ocupam três cards independentes. Títulos, ajudas e totais ficam dentro do respectivo card, acima dos filtros e botões. R(t) é irmão do card de MTBF, com título de mesmo nível; mantém equipamento sincronizado e horizonte próprio.
- Em R(t), título e ajuda ficam na primeira linha. Filtrar análise e equipamento ficam abaixo, em colunas iguais com altura mínima de 48 px; em celular, empilham nessa ordem. O painel de ajuda mantém sua linha própria e os popups dos selects não herdam posições da grade do cabeçalho.

- Revisão dos textos: retirar a data repetida acima do resumo, chamadas genéricas da confiabilidade, subtítulos que repetem os títulos e o parágrafo de R(t) que repete os cards. Remover a instrução de atualização automática dos filtros e o aviso repetido de modelo baseado na amostra. Preservar período nos dados, fórmulas, origem demonstrativa, exclusão de paradas planejadas, escalas independentes, referência de 80%, limites da estimativa e orientações de interação úteis.

- Títulos do panorama/Pareto e rótulos dos quatro indicadores usam SVGs decorativos do componente Icone, preservando os nomes acessíveis, as cores dos temas e os textos dos valores.
- Confiabilidade, evolução mensal, cards R(t) e setas de navegação mensal também usam SVGs do componente Icone. Ícones decorativos permanecem fora dos nomes acessíveis e não substituem rótulos.

Validação em 18/12/2026: build/typecheck e arquitetura aprovados. Suíte com 64 arquivos e 382 testes aprovada usando `npm run test:run -- --config vitest.validation.config.mts` e `NODE_OPTIONS=--no-experimental-webstorage`. Regressões cobrem navegação mensal, ordem dos controles por teclado, sincronização dos seletores, pesquisa por nome e remoção dos textos repetidos. Revisão visual no navegador permanece pendente.

- Remover Sobre os indicadores e seus textos, além do aviso demonstrativo repetido acima da legenda. A origem e as datas fictícias continuam documentadas em Sobre o Pareto.
- Compactar a largura da navegação de datas e do agrupamento, mantendo a área de toque e o funcionamento dos filtros.
- A barra de filtros ocupa a largura disponível, mantendo alturas uniformes e selects de mesma largura, sem o espaço vazio entre agrupamento e filtros.
