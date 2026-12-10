# 05 — Radar: explicar tipos, serviço, SQL e fórmulas

Esta leitura acompanha os arquivos do módulo Analytics usados pelo radar. Complemente com [amostra mensal](../database/entities/radar-sample.md), [causas](../database/entities/radar-sample-cause.md) e [ADR 003](../adr/003-radar-frontend-formulas.md).

## 1. Separar o que cada arquivo sabe

| Arquivo | Sabe | Não deve decidir |
|---|---|---|
| RadarController | HTTP, principal, corpo e filtros | Fórmula a partir de SQL escrito na rota |
| RadarService | Autorização, replay, agrupamento e coordenação | Como chama a coluna de horas no banco |
| RadarMetrics | Conteúdo da amostra e matemática | Quem está autenticado ou como abrir conexão |
| RadarStore | Operações necessárias de persistência | Autorização do endpoint por anotação |
| JdbcRadarStore | SQL, mapeamento, snapshot e linhas | Transformar uma NC em falha resolvida por suposição |
| RadarConfiguration | Conexão das implementações | Outra fórmula para o mesmo indicador |

O contrato é baseado em totais mensais declarados, conforme decisão do responsável pelo produto. Não é telemetria automática e não equivale à duração de uma NC.

## 2. RadarMetrics.java — tipos internos

[Abrir arquivo](../../src/main/java/com/asagitech/management/analytics/domain/RadarMetrics.java).

| Tipo | Papel |
|---|---|
| Cause | Nome/quantidade de uma causa, com validação |
| Sample | Conteúdo da declaração mensal, independente de conexão SQL |
| Entry | Sample mais contexto histórico de frente e rótulo de equipamento |
| Totals | Numeradores, denominador e indicadores do conjunto |
| Series | Os mesmos totais de um mês, com período |
| Group | Categoria e acumulado do Pareto por causa |
| EquipmentGroup | Pareto com UUID de equipamento, além do rótulo |
| Result | Resposta calculada com metadados e origem detalhável |

Esses records não são automaticamente nove agregados ou nove tabelas. São representações com responsabilidades diferentes dentro do cálculo.

### 2.1 Cause e Sample

Cause exige nome e quantidade positiva. Sample exige IDs, período, fonte e horas finitas/não negativas; verifica falhas não negativas e consistência das causas.

As causas são ordenadas para comparar conteúdo de replay sem depender apenas da ordem da lista enviada. O conjunto de nomes detecta repetição; a soma exige correspondência com `resolvedFailures`.

Uma amostra de duas falhas com causas totalizando três não é só um problema visual no Pareto. É um conjunto inconsistente que deve ser recusado antes de confirmar a coleta.

### 2.2 totals

```java
operation += s.operatingHours();
repair += s.repairHours();
failures = Math.addExact(failures, s.resolvedFailures());
```

As variáveis acumulam numeradores e denominador. `Math.addExact` detecta overflow de inteiro em vez de aceitar contagem que deu a volta no limite do tipo. O código também verifica soma de horas finita.

O retorno divide pelas falhas somente quando existe denominador. O tipo `Double`, em vez de `double`, permite null para ausência de base. Esse null é parte da semântica do indicador, não um valor que a interface deve substituir automaticamente por zero.

Exemplo ponderado:

```text
Mês 1: operação 100, reparo 20, falhas 2
Mês 2: operação  80, reparo 10, falhas 1
Total: operação 180, reparo 30, falhas 3
MTBF=60 h; MTTR=10 h; disponibilidade=180/210*100
```

Calcular `(50 + 80) / 2` produziria 65 h e alteraria a fórmula contratada.

### 2.3 reliability

`Math.exp(-hours / mtbf)` implementa R(t) exponencial. A guarda rejeita horizonte inválido e MTBF nulo/não positivo. O modelo supõe taxa constante; o método não treina uma IA nem determina se essa hipótese é adequada a toda máquina.

Com MTBF 50 e horizonte 50, retorna aproximadamente 0,367879. É proporção; para exibir 36,7879%, a tela formata multiplicando por 100. A disponibilidade já retorna percentual, portanto não deve receber a mesma conversão outra vez.

### 2.4 pareto e paretoEquipment

`pareto` recebe mapa de quantidades por causa, ordena por contagem decrescente e desempata por nome em pt-BR. O acumulado é a soma até o grupo dividida pelo total, arredondada para percentual inteiro.

`paretoEquipment` tem identidade adicional: as chaves de contagem representam UUIDs, enquanto os nomes são rótulos. A comparação termina por identidade quando necessário. Máquina renomeada continua no mesmo grupo. Duas máquinas não devem ser fundidas apenas porque um rótulo histórico coincidiu.

O método não força a lei 80/20 nem corta os grupos antes de calcular o denominador.

## 3. RadarService.java — dependências

[Abrir arquivo](../../src/main/java/com/asagitech/management/analytics/application/RadarService.java).

| Campo | Função |
|---|---|
| store | Fronteira da coleta persistida |
| access | Identidade ativa e frente |
| fleet | Equipamento e locks operacionais por contrato de Frota |
| tx | Delimitação da operação de gravação |
| clock | Apuração central controlável nos testes |

O construtor mostra a composição. Não há Kafka ou SQL nessa lista: esta operação não precisa desses detalhes para calcular.

### 3.1 record

O método recebe Sample já construída e inicia a transação. Obtém ator, bloqueia o equipamento e procura o ID da amostra.

Se encontrar uma linha, exige acesso à frente preservada e compara conteúdo. Igualdade permite replay; diferença gera IDEMPOTENCY_CONFLICT. Não retorna amostra antiga para qualquer portador de UUID.

Se for nova, exige equipamento ativo, autoriza sua frente atual e insere pelo store. O banco captura a frente/frota desse registro como histórico. Outro ID no mês já ocupado é recusado pela unicidade.

`fleet.lock` e `lockActive` cumprem papéis no caminho do replay e da nova coleta. Não presuma que toda repetição de chamada de lock permite remover uma delas sem analisar comportamento em equipamento baixado.

### 3.2 get

Obtém ator, procura a amostra e devolve NOT_FOUND se ausente. Quando existe, exige a frente histórica da linha. Essa é a consulta que permite seguir `sourceIds` até o conteúdo e referência de origem.

### 3.3 calculate: ler a janela

Começa por autorização. Converte `from/to` em YearMonth, recusa ordem inválida, mais de 120 meses e horizonte não finito/negativo. Os filtros delimitam a leitura antes dos agrupamentos.

A janela é `[from,to)`: janeiro até março inclui janeiro e fevereiro. Não confundir com filtro por `Instant` das ordens.

### 3.4 calculate: entender as coleções

| Variável | Chave/valor | Responsabilidade |
|---|---|---|
| months | Período → lista de Entry | Calcular cada mês |
| causes | Nome → contagem | Pareto por causa |
| machines | UUID em string → contagem | Pareto por identidade do equipamento |
| machineNames | UUID em string → rótulo | Exibir o snapshot mais recente da população lida |
| series | Lista de Series | Materializar meses da janela, inclusive lacunas |

`computeIfAbsent` cria a lista do mês na primeira ocorrência. `merge` acumula quantidades de uma chave existente ou insere a primeira. `Math::addExact` é a operação usada ao somar as contagens.

Depois da leitura, o laço percorre os meses da janela, não apenas meses que vieram do banco. `getOrDefault(..., List.of())` calcula lacunas como conjunto vazio; não inventa média observada.

### 3.5 calculate: montar Result

`formulaVersion` identifica a regra; `basis` informa fonte declarada; `calculatedAt` vem do Clock. `sampleSize` conta amostras, não falhas. `sourceIds` permite detalhamento. `AVAILABLE` significa que há amostras, não que todos os indicadores tenham denominador positivo.

O resultado inclui nomes de equipamentos, totais, série, os dois Paretos e R(t). A origem do nome não deve ser confundida com a chave de agrupamento.

## 4. RadarStore.java — contrato pequeno de persistência

[Abrir arquivo](../../src/main/java/com/asagitech/management/analytics/application/RadarStore.java).

`find` recupera um fato por ID; `insert` recebe amostra, frente e ator; `list` recebe contexto e janela. O tipo Optional obriga o consumidor a considerar ausência. Nenhum método oferece UPDATE destrutivo de amostra.

O store não é um serviço genérico de relatórios e não calcula novamente MTBF em SQL. A separação deixa a fórmula concentrada em RadarMetrics e o acesso ao banco no adaptador.

## 5. JdbcRadarStore.java — escrita e reconstrução

[Abrir arquivo](../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcRadarStore.java).

### 5.1 insert

O INSERT da amostra captura a frota do equipamento e grava os totais, fonte, frente e ator. Um laço grava as causas na mesma transação do caso de uso. O adaptador recupera a representação persistida para devolver o resultado.

Se uma causa falhar, não basta retornar sucesso porque a linha principal entrou. As constraints diferidas da V12 verificam a soma no commit.

### 5.2 list

Filtra frente histórica e intervalo mensal; equipamento é filtro opcional. Os valores entram como parâmetros. A consulta ordena por período/equipamento/ID/causa e usa REPEATABLE_READ para a leitura.

Há LEFT JOIN para manter amostra sem causas quando o total de falhas é zero. Uma INNER JOIN descartaria essa amostra e poderia perder suas horas da disponibilidade.

### 5.3 read

O JOIN repete as colunas da amostra para cada causa. O método agrupa as linhas por ID antes de reconstruir Sample/Entry. Sem isso, uma amostra com três causas poderia ter suas horas contadas três vezes.

LinkedHashMap mantém a ordem de leitura das amostras; o mapa de listas reúne causas. O resultado reconstruído volta a passar pelas invariantes de Sample. Esse mapeamento é responsabilidade do adaptador, não do frontend.

## 6. RadarController.java — a borda HTTP

[Abrir arquivo](../../src/main/java/com/asagitech/management/analytics/adapters/in/http/RadarController.java).

Input/CauseInput são os tipos do comando HTTP. Anotações validam obrigatoriedade, tamanho e valores não negativos/positivos. Campos numéricos obrigatórios usam wrappers para distinguir ausência de zero válido. O método cria Sample/Cause para aplicar as regras do domínio.

O controller expõe gravação, busca da origem e cálculo. O principal vem do JWT; o supervisor não escolhe livremente `registrada_por_id` no JSON. Escopos são aplicados pela segurança, enquanto o serviço verifica o contexto dos dados.

## 7. RadarConfiguration.java — composição

[Abrir arquivo](../../src/main/java/com/asagitech/management/analytics/configuration/RadarConfiguration.java).

O bean monta RadarService com store, access, fleet, tx e clock. A configuração existe no perfil completo, não no `base`. Alterar dependências de infraestrutura pode exigir mexer nessa composição; alterar fórmula deve passar pelo domínio e contrato versionado.

## 8. V12 e garantia no banco

[Abrir migration](../../src/main/resources/db/migration/V12__create_radar_samples.sql).

| Garantia | Implementação |
|---|---|
| Uma coleta por equipamento/mês | UNIQUE equipamento_id/periodo |
| Período mensal | Data com dia 1 |
| Horas válidas | Checks de não negatividade e finitude |
| Causas válidas | Chave composta, nome e quantidade positiva |
| Soma das causas | Constraint trigger diferida até commit |
| Preservação | Triggers contra update/delete |
| Origem/autoria | Fonte, usuário e horário central persistidos |

Os triggers diferidos aceitam o estado intermediário necessário para inserir pai e filhos, mas exigem o conjunto consistente no commit. Não transformar essa flexibilidade transacional em permissão para confirmar registro incompleto.

## 9. Testes para ler junto

[RadarMetricsTest](../../src/test/java/com/asagitech/management/analytics/domain/RadarMetricsTest.java) verifica totais ponderados, ausência de base, Pareto e rejeição de amostra inválida em Java puro.

[ServiceOrderApiIT](../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), cenário `radarUsesCentralSamplesAndFrontendFormulas`, exercita API, autorização, origem, replay, conflitos, constraints e mudança de frota sem dividir contagens.

Essa divisão é deliberada: a conta pura não comprova trigger, e a existência de migration não comprova que a chamada HTTP exige permissão.

## 10. Perguntas de entendimento e limites

1. Por que Sample não contém Jwt?
2. Qual diferença entre `resolvedFailures` e `sampleSize`?
3. Qual coleção impede que mudança de frota divida o equipamento?
4. Por que LEFT JOIN e agrupamento por amostra são necessários?
5. Quem conserva `sourceReference` e quem pode conferi-la?
6. Por que incluir outra linha do mesmo mês não é retificação?

O contrato legado `/indicators` continua separado. O novo radar não entrega coleta automática de falhas/intervalos, assinatura de boletim ou retificação versionada. Esses limites são parte da explicação correta do código atual. Esta página não executou novamente a suíte: evidências observadas estão em [validation.md](../validation.md).
