# Consultas e erros para frontend

Complementa os aceites em [service-orders](../service-orders/spec.md).

- Outro verificador recupera `cycleId` via GET da NC após submissão; após decisão, o campo é null. Ciclo antigo continua rejeitado.
- GET `/api/v1/nonconformities` exige `workFrontId`; aceita `responsibleId`, `status`, `limit` (padrão 50, máximo 100) e `offset` (padrão 0). Retorna array em ordem `aberta_em,id`, sem misturar frentes ou multiplicar NCs por ciclos.
- DTOs HTTP explícitos descrevem consultas de NC, indicadores, checklist, notificações, acesso, frota e conteúdo/histórico da ordem, preservando os nomes existentes.
- Erros possuem `code`, `detail` e `fieldErrors` (array, vazio quando inaplicável). Cada erro de campo tem `field` e `message`; valores enviados não são incluídos.
- JWT ausente/inválido retorna 401; escopo insuficiente retorna 403. O perfil base continua bloqueando negócio com 403.
- Corpo validável inválido retorna 422; formato HTTP/JSON inválido retorna 400. Conflitos preservam 409.

## Consultas de ordens

- As barras de seções e situações seguem a referência de Conclusões: trilho claro, inativos transparentes e indicador azul com texto branco, sem relevo. Preservam dimensões, responsividade, contadores, foco, clique, teclado e gestos. O tema escuro usa trilho com superfície própria.


- A troca de seção por gesto ocorre no painel abaixo da barra de seções, com dica nesse painel. A barra aceita clique e teclado. O gesto exige direção horizontal e 60 px, preserva rolagem vertical e ignora campos, botões, links e filtros. Gestos curtos/cancelados e extremos não trocam seção. Resultados de inspeções conservam seu gesto próprio de situação; cards de NC conservam ações laterais. O perfil técnico não troca para seções administrativas. Movimento reduzido permite navegar sem deslocamento visual.
- Feedback de interação: botões de detalhes, tratamento, limpar filtros, desfazer, erros e situações sobem 2 px no hover com mouse e comprimem para escala 0,97 durante a pressão. A busca sobe 2 px ao receber foco. Avisos, erros e estados vazios entram em 220 ms; o ícone de detalhes aumenta discretamente enquanto expandido. Os efeitos respeitam movimento reduzido, não alteram as cores de situação e não reiniciam a entrada da lista a cada caractere digitado.
- A consulta de inspeções se divide em três divs independentes: panorama (título e indicadores), filtros (busca, situações e critérios) e resultados (contagem e registros). Os três blocos têm superfície branca, padding e bordas consistentes.
- Somente arrastar horizontalmente a div de resultados percorre a situação anterior/próxima (Todas, Em andamento, Aguardando validação, Concluídas, Canceladas), sem trocar a seção da página ou ultrapassar os limites. A barra de situações funciona por clique/teclado, sem arrasto. O panorama também não troca filtros por arrasto. Usa o mesmo limiar de 60 px do checklist, captura após reconhecer a direção horizontal e preserva rolagem vertical, campos e botões. Gesto cancelado não troca o filtro; ações dos cards continuam disponíveis pelo botão Mostrar ações.
- O bloco de filtros segue uma pirâmide centralizada: situações na base ocupam 100% da largura interna, alinhadas às bordas dos cards de resultados abaixo; equipamento/criticidade/período ocupam 88,5% e a busca 75%. Para preservar o uso em telas menores, busca e critérios têm mínimos desejados de 520/600 px, limitados a 100% do espaço disponível. Espaçamento vertical de 16 px, sem margens negativas. Equipamento, criticidade e período usam colunas iguais em telas amplas. A ordem visual acompanha a ordem de teclado.
- Ajuste posterior solicitado: a barra de situações conserva 100% da largura; somente os botões internos ocupam 75% de cada uma das cinco colunas, centralizados, preservando altura, fonte e padding. Até 600 px de conteúdo, as opções usam duas colunas e a última fica centralizada com a mesma largura das outras. Busca e demais critérios preservam suas dimensões.

GET /service-orders preserva array v1 e aceita equipmentId, status (OPEN/CANCELLED), from inclusivo e to exclusivo sobre aberta_em. Frente historica obrigatoria e filtros precedem paginacao. Headers X-Total-Count, X-Limit, X-Offset e X-Has-Next descrevem a mesma populacao em snapshot consistente. Limites de data podem ser informados separadamente; intervalo invertido/vazio retorna 422.
