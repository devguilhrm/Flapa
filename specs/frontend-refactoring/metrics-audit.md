# Revisão de indicadores e fontes — 11/12/2026

## Fórmulas preservadas

| Indicador | Proprietário da implementação | Regra observada |
| --- | --- | --- |
| MTBF | `manutencao/planejamento/domain/confiabilidade.ts` | Soma das horas de operação dividida pela soma das falhas resolvidas. |
| MTTR | Mesmo arquivo | Soma das horas de reparo dividida pelas mesmas falhas resolvidas. |
| Disponibilidade | Mesmo arquivo | Operação / (operação + reparo), multiplicado por 100. |
| R(t) | `domain/estimar-confiabilidade.ts` | `exp(-t/MTBF)`; pressupõe taxa constante. Sem MTBF positivo ou com horizonte inválido, retorna `null`. |
| Pareto | `domain/regras.ts`, função `calcularPareto` | Agrupa por causa/equipamento, ignora quantidades não positivas, ordena quantidade decrescente com desempate pt-BR e arredonda o acumulado percentual. |

Não se calcula média das médias mensais para obter o total. `criarConsultaConfiabilidade` soma a população selecionada e só então calcula as razões; preserva meses sem amostra no eixo, com indicadores indisponíveis. Horas negativas/não finitas e contagem fracionária de falhas são rejeitadas na confiabilidade. A fonte de Pareto atual é uma amostra demonstrativa conhecida; não foi criada uma nova política de validação de entrada nessa função.

Os testes em `manutencao/planejamento/tests/confiabilidade.test.ts` verificam fórmulas, indisponibilidade, entradas inválidas, filtro, meses e a correspondência entre as quantidades mensais e o Pareto. As fórmulas não foram alteradas na refatoração.

## Correção de recorte comum — RF42

A revisão identificou que a seleção de equipamento do radar chegava ao resumo, série e R(t), mas não ao Pareto. O teste da página foi ampliado e falhou: o resumo mostrava 36 falhas da Escavadeira 203, enquanto o Pareto mantinha 100.

`RadarMetricasPagina` agora passa a seleção para `PainelPareto`, que filtra sua população antes de chamar a fórmula já existente. Barras, acumulado, total e tabela de valores derivam do mesmo array `grupos`. A chave da animação inclui equipamento e dimensão. O teste passou após a correção; a opção sem equipamento continua usando toda a amostra.

## Histórico, conclusões e home

- `historico/domain/regras.ts` agrupa os eventos em novas coleções por identidade e entidade. A ordenação da consulta ocorre nessas coleções, sem ordenar o array de entrada. O enriquecimento de snapshots pertence à operação separada de registro de observações.
- `conclusoes/domain/regras.ts` aplica frente, estado e período antes de compor os rankings e utiliza as quantidades de NC por inspeção sem somar duas representações do mesmo achado.
- `panorama/domain/regras.ts` constrói novas projeções de agenda e inspeções e ordena o resultado, preservando a origem demonstrativa e a identidade de cada registro.
- `visao-geral/domain/calcular.ts` mantém estoque de pendências separado da população concluída no período. Sua ordenação usa o resultado de `filter`, sem modificar a coleção de origem.
- A consolidação da home recebe `FonteHome`. As fontes concretas são montadas pela composição; o domínio não acessa navegador, HTTP ou repositórios.

Os testes existentes de histórico, conclusões, panorama e home continuam cobrindo população, datas, frentes e correspondência entre séries e registros. Os exemplos permanecem identificados como exemplos; nenhuma consulta desta revisão foi homologada com dados centrais do backend.

## Limites mantidos

O radar local identifica equipamento pelo rótulo da amostra e trabalha com o período demonstrativo informado pela interface. A evolução para IDs centrais, autorização real e dados históricos do servidor pertence à integração funcional. Esta revisão não transforma leitura local em evidência de operação central nem redefine o significado de falha resolvida.
