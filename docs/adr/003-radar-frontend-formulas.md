# ADR 003 — Contrato do radar e totais mensais declarados

Decisão: aceita pelo usuário em 9 de dezembro de 2026, após comparação com `Saga-senai/frontend/src/modules/manutencao/planejamento/domain`.

## Contexto

O frontend usa exemplos mensais, MTBF/MTTR por falhas resolvidas, disponibilidade percentual e R(t) exponencial. A especificação anterior propunha populações diferentes por início/restabelecimento de falha. O usuário determinou preservar os cálculos e regras do frontend.

## Decisão

O contrato `radar-frontend-v1` usa somas centrais de horas de operação/reparo e falhas resolvidas. MTBF = operação/falhas resolvidas; MTTR = reparo/falhas resolvidas. Disponibilidade = operação/(operação+reparo)*100. R(t) = exp(-t/MTBF), sob hipótese de taxa constante. Denominador zero retorna null. A série calcula cada mês; totais dividem as somas, sem média de médias. MTR corresponde ao MTTR encontrado no código.

Supervisores registram amostras mensais imutáveis, com UUID, referência de origem, frente/frota históricas, ator/horário central e causas cuja soma corresponde às falhas. Uma amostra por equipamento/mês evita dupla contagem; replay idêntico recupera a mesma amostra. A API não importa exemplos locais. Pareto agrupa causas/equipamentos, ordena por quantidade e nome e informa acumulado percentual arredondado, sem impor 80/20.

## Consequências e limites

O novo radar explicita `basis=DECLARED_MONTHLY_TOTALS`: valida consistência dos dados declarados, não comprova fisicamente horas ou falhas. Coleta automática por eventos/intervalos é uma capacidade futura distinta. Não usar tempo de NC como reparo ativo. O endpoint legado `/indicators` mantém seu contrato de confiabilidade indisponível por ausência dessa coleta; clientes do radar usam `/indicators/radar`.

Amostras não podem ser sobrescritas nem somadas novamente para corrigir dados. Retificação de amostra requer um futuro contrato versionado que preserve origem e substituição. A frente/frota armazenada é snapshot temporal deliberado. A referência de origem deve permitir conferência operacional pelo supervisor.
