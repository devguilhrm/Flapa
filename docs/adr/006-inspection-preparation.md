# ADR 006 — Preparação versionada e leituras exatas da inspeção

Estado: adotada no incremento de MVP03 da Feature 005, em 13/12/2026.

## Contexto

Local, operador, observação geral e medidores estavam disponíveis apenas no fluxo demonstrativo. Precisam sobreviver à recarga, participar do manifesto e permitir recuperação de resposta perdida sem incorporar versões posteriores da revisão. A chegada offline não determina a ordem física das leituras.

## Decisão

Execução possui `preparacao_revisao`: comandos UUID imutáveis com revisão, ator, versão-base, conteúdo e recebimento central. Cada gravação válida incrementa a revisão e audita na mesma transação. O recibo é a versão produzida, preservada no replay. A maior versão-base fornece a preparação vigente; retificação herda o conteúdo de origem enquanto não possuir preparação própria. Duplicação de conteúdo entre versões é snapshot temporal deliberado, sem reconciliar o passado com o cadastro atual.

Valores permanecem BigDecimal no domínio. A borda de leitura retorna decimais textuais, evitando perda de precisão no JavaScript. Horas admitem 16 dígitos inteiros e duas casas; quilômetros, 18 dígitos inteiros. Esses limites são capacidade técnica, sem teto operacional adicional. PostgreSQL usa NUMERIC com CHECK explícito de precisão, pois typmod poderia arredondar antes da validação.

Equipamento é bloqueado antes de ordem e revisão. A sequência considera eventos da revisão da própria execução e das últimas revisões com preparação das outras ordens do equipamento. Compara o horário declarado com antecessores/sucessores; recebimento central só desempata o mesmo instante. Cancelar uma OS não apaga suas leituras. A retificação preserva a interpretação anterior no manifesto/documento de origem. SQL direto também protege versão, selagem, precisão, sequência e imutabilidade.

O manifesto só acrescenta campos de preparação quando eles existem. Revisões históricas sem preparação mantêm seus hashes/bytes e não recebem zero ou backfill inventado. O frontend coordena respostas, fotos e preparação pela versão corrente e conserva o comando após iniciar envio.

## Decisão de correção após selagem em 16/12/2026

O usuário determinou que a correção de medidores após selagem exige decisão de gestor. A V29 acrescenta motivo ao comando preservado. A aplicação e o banco verificam alterações de leitura/instante em relação à preparação herdada da origem. O gestor envia o comando na retificação com motivo e versão. O recibo conserva ator, motivo, conteúdo e versão produzida. A revisão selada e seu documento permanecem associados ao conteúdo confirmado. A comparação cronológica entre os demais eventos continua aplicável.

## Alternativas e limites

Colunas mutáveis na revisão não conservariam o comando para recuperar o recibo original. Uma tabela por campo não representaria invariantes adicionais. O registro completo é proporcional ao consumidor atual e conserva os comandos anteriores.

A V30 registra políticas versionadas por modelo (não aplicável, opcional e obrigatório), preservadas em cada revisão e herdadas na retificação. O legado permanece não configurado; medidor não aplicável rejeita leitura e o obrigatório impede selagem sem valor. Políticas configuradas integram o manifesto. A ficha central consulta a última leitura autorizada por medidor, com instante declarado e desempate central, origem e frente histórica. Essas capacidades foram verificadas no PostgreSQL e no navegador; consultar progress.md. Substituição/reset físico e fila offline durável permanecem separados. Não inferir medidores pelo nome da categoria.
