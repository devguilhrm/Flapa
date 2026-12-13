# Algoritmos e indicadores

## A01 — Salvar lote

Autenticar → autorizar frente histórica → bloquear ordem e revisão → verificar `DRAFT` e versão-base → verificar item pertencente ao checklist, duplicidade, condição/NA e tamanho da observação → atualizar todas as respostas → incrementar versão uma vez → commit. Erro em qualquer item desfaz o lote. `RevisionService.save` coordena; `JdbcRevisionRepository` persiste. O mesmo caso de uso atende HTTP e sync.

## A02 — Pendências

Para cada item da versão, `ChecklistCompletion.pending` verifica resposta obrigatória, NA permitido, observação para resultado NC e evidência obrigatória. Evidência conta somente após validação e persistência dos bytes. Respostas conformes não exigem foto/observação por essas flags, que são específicas da NC.

Progresso visual pode ser `itens respondidos / itens da versão`; não autoriza selagem. O servidor publica respostas/perguntas e pendências; o percentual visual não é persistido. Um checklist visualmente preenchido ainda pode ter impedimentos.

## A03 — NC e retificação

Selagem exige pendências vazias e classificação de cada item NC. O UUID de cada classificação identifica uma NC. A classificação inicial e seu histórico são inseridos com o manifesto e a outbox na mesma transação.

Retificação copia respostas/evidências da última revisão selada para nova revisão, com origem e motivo. Um vínculo `nao_conformidade_revisao` associa a NC preservada à resposta da nova revisão. Reutilizar NC exige mesma ordem/item/classificação; não cria uma segunda NC. Uma nova ocorrência recebe outro UUID. Retirar um resultado NC do conteúdo retificado não conclui automaticamente o tratamento já aberto: fechamento depende de verificação.

## A04 — Tratamento e histórico

`TreatmentState` restringe transições. `TreatmentService` exige responsável autorizado, versão atual, início válido, ciclo corrente, observação e outro verificador. Submissão cria ciclo e intervenção congelada; decisão encerra o ciclo. Reprovação permite outra tentativa, preservando ações e decisões anteriores. SQL impede alterar auditoria, histórico, intervenção e decisão já gravados.

O histórico da ordem retorna auditoria, revisões e NCs. Não é um motor genérico de reconstrução de qualquer estado passado. Datas centrais são usadas para abertura, gravação, selagem e decisão. O início da intervenção é informado pelo executor e deve ser validado operacionalmente; ele não é evidência automática de duração ativa de reparo.

## A05 — Manifesto e PDF

1. Ordenar respostas por UUID de item, evidências por UUID e classificações por UUID.
2. Capturar IDs/contexto, dados do equipamento/frente na selagem, perguntas, respostas, hashes de arquivos, classificações e autor da selagem.
3. Serializar cabeçalho `FLAPA-MANIFEST-1`, seguido de cada campo como `<tamanho-em-bytes-UTF8>:<valor>\n`. Comprimento explícito evita colisões de separador, inclusive com acentos e novas linhas.
4. Calcular SHA-256 do conteúdo e preservar manifesto/estado selado.
5. Registrar concordância do usuário com esse hash e uma intenção explícita.
6. Renderizar PDF a partir do manifesto. Persistir bytes e SHA-256 próprios, com unicidade `(revisão, template)`.

Hash comprova integridade de conteúdo, não identidade certificada. O PDF é uma representação do manifesto e referencia as evidências por ID/hash; não embute todas as fotografias. Dados cadastrais são fotografados na selagem, não na abertura do rascunho.

## Cálculos centrais

`JdbcDashboardQuery` executa as leituras em transação `REPEATABLE_READ`, depois de validar gestor e frente. A fórmula `flapa-v2` acompanha o ciclo explícito da Feature 005: a população usa OS COMPLETED com conclusão central em `[from,to)`; o conteúdo selecionado é a última revisão selada atual. Selagem sem conclusão e registros legados sem conclusão explícita não são contados como concluídos. Fotos e retificações não multiplicam contagens nem alteram a data central original da conclusão. A fórmula anterior `flapa-v1` usava a primeira selagem; clientes devem observar formulaVersion ao comparar resultados.

| Indicador | Implementação/fórmula |
|---|---|
| IND01 | `completedOrders`: ordens distintas COMPLETED com `concluida_em` em `[from,to)` |
| IND02 | `ordersWithNonconformities` e razão sobre concluídas, pela última revisão selada |
| IND03 | `conformityRatio = conformingAnswers / (conformingAnswers + nonconformingAnswers)`; NA excluído |
| IND04 | NCs atualmente pendentes da frente; não limitadas pela coorte de abertura |
| IND05 | Pendências com criticidade `CRITICAL` |
| IND06 | Pendências com prazo anterior à apuração; sem prazo contadas separadamente |
| IND07 | Média em horas de `concluida_em - aberta_em`, para NCs atualmente concluídas com conclusão na janela |
| IND08 | NCs abertas na janela e atualmente concluídas / NCs abertas na janela não canceladas |
| IND09 | NCs da coorte que possuem ciclo de tratamento / tamanho da coorte; significa intervenção submetida neste contrato |
| IND10 | NCs distintas abertas na janela por equipamento; desempate por frota e ID, máximo 100 grupos |
| IND11 | Reservas por início na janela; atendimento vinculado à ordem por ID; atraso exige reserva ainda pendente e fim vencido |
| IND12 | `activity`: ordens IN_PROGRESS e NCs aguardando verificação; listas detalhadas nas APIs operacionais |
| IND13 | Fatos do histórico da ordem e revisões; reconstrução temporal arbitrária não implementada |
| IND14 | Top 3 por responsável da conclusão explícita na janela; desempate por nome/ID |
| IND15 | NCs distintas por equipamento/componente/defeito na janela; limiar atual fixo em 2, informado na resposta; máximo 100 grupos |

Resultados sem denominador ou duração observada são `null`, nunca zero artificial. Proporção é decimal, não porcentagem. O frontend formata unidades, filtros e gráficos; não substitui as fórmulas nem cria totais de exemplos locais.

## Radar operacional por totais declarados (decisao aceita)

Conforme ADR 003, o radar usa as formulas do frontend: MTBF = soma de horas de operacao / soma de falhas resolvidas; MTTR = soma de horas de reparo / soma de falhas resolvidas. Disponibilidade = operacao / (operacao + reparo) * 100. R(t) = exp(-t/MTBF), assumindo taxa constante. Sem denominador ou MTBF positivo, resultado null. A fonte e DECLARED_MONTHLY_TOTALS, com amostras centrais autorizadas por supervisor e referencias consultaveis; nao inclui exemplos locais. Totais sao ponderados pelas somas; nunca media de medias mensais.

Pareto agrega quantidades por causa/equipamento, ordena decrescente e desempata por nome em pt-BR. Acumulado = arredondamento de 100 * soma acumulada / total, sem truncar os grupos antes do denominador. A serie mensal inclui lacunas sem inventar medias. RadarMetrics implementa as regras em Java puro. `/indicators/radar` e o novo contrato; a secao abaixo descreve a alternativa futura baseada em eventos, nao a formula aceita para o radar.

## MTBF e MTTR por intervalos: alternativa futura

O levantamento anterior não comprovou algoritmos MTBF/MTTR implementados; encontrou tempo até conclusão de NC. Não tratar esses três indicadores como equivalentes.

MTBF alvo = horas efetivamente operando na janela / falhas confirmadas iniciadas na janela. MTTR alvo = média das horas ativas de reparo de cada falha restabelecida na janela, incluindo o reparo completo dessa coorte e excluindo pausas. Duas pessoas em paralelo não duplicam tempo decorrido. Com 100 h e duas falhas, MTBF = 50 h; reparos de 2 h e 4 h dão MTTR = 3 h. Uma NC aberta por 20 h contribui ao IND07, não automaticamente ao MTTR.

Algoritmo necessário para intervalos: ordenar por início; manter intervalo corrente; se o próximo começa antes ou no fim corrente, ampliar o fim pelo máximo; caso contrário, somar o intervalo e iniciar outro; somar o último. Para MTBF, recortar operação à janela antes de unir. Para MTTR, unir por falha e subtrair pausas validadas. Zero falhas ou ausência de cobertura retorna indisponibilidade/`null`, com amostra e motivo.

Antes de ativar: definir falha operacional, registrar início/restabelecimento, intervalos de operação/reparo/pausa, validar cobertura, sobreposições, timezone e resets de horímetro. As entidades estão no alvo expandido. A API atual retorna `reliability.status=UNAVAILABLE`, `mtbfHours=null` e `mttrHours=null`. Não há implementação fingindo inferir falha a partir de qualquer resposta NC.
