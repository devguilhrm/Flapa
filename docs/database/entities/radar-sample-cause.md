# causa_amostra_radar — Detalhamento do Pareto

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `analytics`. **Tabela aplicada:** `causa_amostra_radar`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Distribui as falhas resolvidas da amostra em nomes de causa e quantidades; não é FK para tipo_defeito.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `amostra_id` | `uuid` | Não | Amostra mensal proprietária das causas. |
| `nome` | `varchar` | Não | Nome da causa declarada; não é FK para o catálogo tipo_defeito. |
| `quantidade` | `int8` | Não | Contagem positiva de falhas atribuídas a esta causa. |

## 3. Relações e identidade

Esta tabela referencia:

- `amostra_id` → [amostra_radar.id](radar-sample.md).

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. RadarController

[RadarController.java](../../../src/main/java/com/asagitech/management/analytics/adapters/in/http/RadarController.java)

Recebe amostra validada e expõe consulta mensal e origem por ID. Contrato usa período mensal, não os instantes da consulta de ordens.

**Pontos de navegação na classe/contrato:** `record`, `get`, `calculate`.

### 4.2. RadarMetrics

[RadarMetrics.java](../../../src/main/java/com/asagitech/management/analytics/domain/RadarMetrics.java)

Java puro com Sample/Cause e algoritmos de totais, Pareto e R(t). Horas/falhas vêm de dados declarados; não são inferidas de NCs.

**Pontos de navegação na classe/contrato:** `totals`, `reliability`, `paretoEquipment`, `pareto`.

- **`totals`:** Soma numeradores e falhas antes de dividir; não calcula média simples das médias mensais.
- **`reliability`:** Retorna exp(-t/MTBF) com guardas de base/horizonte, assumindo taxa constante.
- **`pareto`:** Ordena causas por quantidade e nome e divide acumulado pelo total, com arredondamento percentual.
- **`paretoEquipment`:** Conserva UUID como identidade e usa o rótulo só para exibição/desempate.

### 4.3. RadarService

[RadarService.java](../../../src/main/java/com/asagitech/management/analytics/application/RadarService.java)

Coordena usuário/frente, lock e replay da amostra e consulta os fatos. Soma por mês e por equipamento estável antes de montar a resposta com fórmula/basis/sourceIds.

**Pontos de navegação na classe/contrato:** `record`, `get`, `calculate`.

- **`record`:** Bloqueia equipamento, procura replay e exige frente histórica se já existir; nova coleta exige equipamento ativo e frente atual autorizada.
- **`calculate`:** Autoriza janela mensal, consulta fatos e usa mapas separados para mês, causa, identidade e rótulo do equipamento antes dos cálculos.
- **`get`:** Recupera a amostra e sua referência de origem somente após conferir a frente preservada.

### 4.4. RadarStore

[RadarStore.java](../../../src/main/java/com/asagitech/management/analytics/application/RadarStore.java)

Porta de leitura/inserção das amostras. Não altera as tabelas de ordens ou de tratamento.

**Pontos de navegação na classe/contrato:** `find`, `insert`, `list`.

### 4.5. JdbcRadarStore

[JdbcRadarStore.java](../../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcRadarStore.java)

Insere amostra/causas, captura frota e frente históricas e monta registros em consulta com JOIN. Usa snapshot para leitura; constraints diferidas verificam o total no commit.

**Pontos de navegação na classe/contrato:** `find`, `insert`, `list`, `read`.

- **`insert`:** Grava pai/causas e captura snapshot de frota na transação do serviço; o commit verifica a soma diferida.
- **`list`:** Aplica frente histórica, janela e equipamento antes de reconstruir as amostras.
- **`read`:** Agrupa linhas do JOIN por amostra, evitando contar suas horas uma vez para cada causa.

## 5. Regra e execução observável

Quantidade positiva e nome não vazio; chave amostra/nome. Constraint diferida exige soma compatível com total mensal; update/delete são bloqueados.

**Exemplo para acompanhar no código:** Duas causas com quantidades 1 e 1 explicam duas falhas; uma soma 3 não pode confirmar amostra com total 2.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V12__create_radar_samples.sql](../../../src/main/resources/db/migration/V12__create_radar_samples.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcRadarStore.java](../../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcRadarStore.java) | 23, 47 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `radarUsesCentralSamplesAndFrontendFormulas`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
