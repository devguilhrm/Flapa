# equipamento — Entidade com comportamento

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `fleet`. **Tabela aplicada:** `equipamento`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Raiz da frota com identidade estável, versão, modelo, frota e estado ativo. Frente corrente é obtida da lotação aberta.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `modelo_id` | `uuid` | Não | Modelo físico do equipamento; não é modelo de formulário. |
| `frota` | `varchar` | Não | Número/rótulo da máquina; UUID continua sendo sua identidade estável. |
| `ativo` | `bool` | Não | Habilitação atual do cadastro. A validação do fluxo considera esse estado. |
| `versao` | `int8` | Não | Controle de concorrência do estado. Não confundir com número de revisão ou de publicação. |

## 3. Relações e identidade

Esta tabela referencia:

- `modelo_id` → [modelo_equipamento.id](equipment-model.md).

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [agendamento_ordem_servico.equipamento_id](service-order-schedule.md) → `equipamento.id`.
- [amostra_radar.equipamento_id](radar-sample.md) → `equipamento.id`.
- [historico_equipamento.equipamento_id](equipment-history.md) → `equipamento.id`.
- [lotacao_equipamento.equipamento_id](equipment-allocation.md) → `equipamento.id`.
- [ordem_servico.equipamento_id](service-order.md) → `equipamento.id`.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. EquipmentController

[EquipmentController.java](../../../src/main/java/com/asagitech/management/fleet/adapters/in/http/EquipmentController.java)

Expõe detalhe, referências, edição, transferência, baixa e histórico. Não altera a lotação por uma chamada SQL direta no controller.

**Pontos de navegação na classe/contrato:** `references`, `audit`, `get`, `history`, `edit`, `transfer`, `deactivate`.

### 4.2. Equipment

[Equipment.java](../../../src/main/java/com/asagitech/management/fleet/domain/Equipment.java)

Representa estado e operações válidas da máquina. Normaliza frota, exige ativo/versão e produz estados seguintes preservando identidade.

**Pontos de navegação na classe/contrato:** `requireVersion`, `requireActive`, `edit`, `transfer`, `deactivate`.

### 4.3. EquipmentService

[EquipmentService.java](../../../src/main/java/com/asagitech/management/fleet/application/EquipmentService.java)

Coordena autorização, locks, versão, replay e persistência. Transferência exige origem e destino; tempo vem do Clock injetado.

**Pontos de navegação na classe/contrato:** `create`, `get`, `audit`, `references`, `authorized`, `history`, `edit`, `transfer`, `deactivate`.

- **`create`:** Coordena identidade de cadastro, acesso inicial e gravação consistente de equipamento/lotação/histórico.
- **`transfer`:** Autoriza origem/destino, verifica replay/versão e persiste o estado seguinte sem alterar ordens históricas.
- **`deactivate`:** Exige motivo e versão, preservando dados anteriores; não cancela automaticamente todas as ordens e reservas.
- **`history`:** Consulta lotações autorizadas; audit é a trilha das ações, portanto os dois métodos não são sinônimos.

### 4.4. EquipmentRepository

[EquipmentRepository.java](../../../src/main/java/com/asagitech/management/fleet/application/EquipmentRepository.java)

Porta para estado do equipamento, lotações, referências e trilha. Allocation é projeção de leitura, não comando de transferência.

**Pontos de navegação na classe/contrato:** `find`, `matches`, `insert`, `save`, `allocations`, `history`, `references`.

### 4.5. JdbcEquipmentRepository

[JdbcEquipmentRepository.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentRepository.java)

find carrega o estado com a lotação aberta; insert cria equipamento/lotação/histórico; save troca lotação quando a frente muda e grava a trilha. matches ajuda a reconhecer reenvio.

**Pontos de navegação na classe/contrato:** `matches`, `find`, `insert`, `save`, `allocate`, `history`, `allocations`, `references`.

- **`find`:** Se solicitado, bloqueia a máquina antes de projetar Equipment com a frente da lotação aberta.
- **`save`:** Atualiza estado; quando frente muda encerra a lotação corrente e insere a seguinte; registra histórico junto.
- **`matches`:** Procura versão/ação/motivo compatíveis na trilha para reconhecer repetição da transição.

### 4.6. EquipmentAccess

[EquipmentAccess.java](../../../src/main/java/com/asagitech/management/fleet/api/EquipmentAccess.java)

Contrato Java público com snapshots e locks operacionais. Consumidores recebem IDs e contexto escalar, sem modificar Equipment internamente.

**Pontos de navegação na classe/contrato:** `current`, `lockActive`, `lock`.

### 4.7. JdbcEquipmentAccess

[JdbcEquipmentAccess.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentAccess.java)

Implementa leitura/lock de equipamento e frente corrente. lockActive também exige equipamento ativo para novos fluxos operacionais.

**Pontos de navegação na classe/contrato:** `lock`, `lockActive`, `current`, `missing`.

## 5. Regra e execução observável

Domínio normaliza frota e protege transições; índice normalizado protege duplicidade. Locks e versão coordenam cadastro/edição/transferência/baixa.

**Exemplo para acompanhar no código:** Renomear FL-001 não muda o UUID nem pode dividir o Pareto em duas máquinas.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V1__create_service_order_foundation.sql](../../../src/main/resources/db/migration/V1__create_service_order_foundation.sql).
- [V7__strengthen_history_and_rectification.sql](../../../src/main/resources/db/migration/V7__strengthen_history_and_rectification.sql).
- [V8__create_service_order_schedule.sql](../../../src/main/resources/db/migration/V8__create_service_order_schedule.sql).
- [V11__equipment_lifecycle.sql](../../../src/main/resources/db/migration/V11__equipment_lifecycle.sql).
- [V12__create_radar_samples.sql](../../../src/main/resources/db/migration/V12__create_radar_samples.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [RadarController.java](../../../src/main/java/com/asagitech/management/analytics/adapters/in/http/RadarController.java) | 40, 41 |
| [JdbcDashboardQuery.java](../../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcDashboardQuery.java) | 101 |
| [JdbcRadarStore.java](../../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcRadarStore.java) | 33 |
| [RadarMetrics.java](../../../src/main/java/com/asagitech/management/analytics/domain/RadarMetrics.java) | 7 |
| [EquipmentController.java](../../../src/main/java/com/asagitech/management/fleet/adapters/in/http/EquipmentController.java) | 46, 54, 60, 67, 75, 82 |
| [FleetCatalogController.java](../../../src/main/java/com/asagitech/management/fleet/adapters/in/http/FleetCatalogController.java) | 52, 64 |
| [JdbcEquipmentAccess.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentAccess.java) | 21, 38 |
| [JdbcEquipmentRepository.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentRepository.java) | 12, 33, 39, 56, 65 |
| [JdbcFleetQueries.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcFleetQueries.java) | 28 |
| [EquipmentService.java](../../../src/main/java/com/asagitech/management/fleet/application/EquipmentService.java) | 41 |
| [Equipment.java](../../../src/main/java/com/asagitech/management/fleet/domain/Equipment.java) | 11 |
| [ScheduleController.java](../../../src/main/java/com/asagitech/management/scheduling/adapters/in/http/ScheduleController.java) | 40 |
| [JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | 36 |
| [JdbcRevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java) | 47 |
| [OrderService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/OrderService.java) | 30 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `transfersEquipmentWithoutRewritingInspectionAndDeactivatesIt`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).

## Complemento V26 — 15/12/2026

Ano de fabricação (`ano_fabricacao`, inteiro entre 1 e 9999) e código interno (`codigo_interno`, texto de até 160 caracteres) são opcionais. O intervalo do ano representa sua capacidade de formato, sem validação por data corrente. Ausência permanece NULL, sem backfill. Código interno conserva caixa e não substitui a série física. Transferência, baixa e reativação preservam ambos. Patrimônio continua sem unicidade; série continua globalmente única pela V14. JSON de escrita/detalhe: identification.manufactureYear/internalCode; projeção de lista: manufactureYear/internalCode.

## Complemento V27

As colunas `disponibilidade` e `operacao` preservam declarações independentes. A migration mantém NULL nos registros sem informação. O comando do gestor altera um eixo sob lock e grava o valor declarado, o motivo e a autoria em `historico_equipamento` na mesma transação. Baixa, reativação e transferência preservam os valores.
