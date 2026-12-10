# modelo_equipamento — Referência de modelo físico

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `fleet`. **Tabela aplicada:** `modelo_equipamento`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Une fabricante, categoria e nome do modelo de máquina. É diferente de modelo de checklist.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `fabricante_id` | `uuid` | Não | Referência ao fabricante do modelo. |
| `categoria_id` | `uuid` | Não | Categoria que permite relacionar modelo físico e elegibilidade de checklist. |
| `nome` | `varchar` | Não | Nome legível do conceito; a identidade relacional é dada pela chave, não pelo rótulo. |

## 3. Relações e identidade

Esta tabela referencia:

- `categoria_id` → [categoria_equipamento.id](equipment-category.md).
- `fabricante_id` → [fabricante.id](manufacturer.md).

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [equipamento.modelo_id](equipment.md) → `modelo_equipamento.id`.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. FleetCatalogController

[FleetCatalogController.java](../../../src/main/java/com/asagitech/management/fleet/adapters/in/http/FleetCatalogController.java)

Recebe cadastros simples de fabricante/categoria/modelo e encaminha o ator autenticado aos comandos de Frota.

**Pontos de navegação na classe/contrato:** `manufacturer`, `category`, `model`, `equipment`.

### 4.2. FleetCatalogCommands

[FleetCatalogCommands.java](../../../src/main/java/com/asagitech/management/fleet/application/FleetCatalogCommands.java)

Porta de comandos do catálogo de Frota. Seus tipos de entrada descrevem referências, sem criar agregados artificiais por tabela.

**Pontos de navegação na classe/contrato:** `createManufacturer`, `createCategory`, `createModel`.

### 4.3. JdbcFleetCatalogCommands

[JdbcFleetCatalogCommands.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcFleetCatalogCommands.java)

Revalida ator e escreve as referências da frota. FKs/unicidades continuam arbitrando compatibilidade dos IDs e duplicidade no banco.

**Pontos de navegação na classe/contrato:** `name`, `createManufacturer`, `createCategory`, `createModel`.

### 4.4. EquipmentService

[EquipmentService.java](../../../src/main/java/com/asagitech/management/fleet/application/EquipmentService.java)

Coordena autorização, locks, versão, replay e persistência. Transferência exige origem e destino; tempo vem do Clock injetado.

**Pontos de navegação na classe/contrato:** `create`, `get`, `audit`, `references`, `authorized`, `history`, `edit`, `transfer`, `deactivate`.

- **`create`:** Coordena identidade de cadastro, acesso inicial e gravação consistente de equipamento/lotação/histórico.
- **`transfer`:** Autoriza origem/destino, verifica replay/versão e persiste o estado seguinte sem alterar ordens históricas.
- **`deactivate`:** Exige motivo e versão, preservando dados anteriores; não cancela automaticamente todas as ordens e reservas.
- **`history`:** Consulta lotações autorizadas; audit é a trilha das ações, portanto os dois métodos não são sinônimos.

### 4.5. JdbcEquipmentRepository

[JdbcEquipmentRepository.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentRepository.java)

find carrega o estado com a lotação aberta; insert cria equipamento/lotação/histórico; save troca lotação quando a frente muda e grava a trilha. matches ajuda a reconhecer reenvio.

**Pontos de navegação na classe/contrato:** `matches`, `find`, `insert`, `save`, `allocate`, `history`, `allocations`, `references`.

- **`find`:** Se solicitado, bloqueia a máquina antes de projetar Equipment com a frente da lotação aberta.
- **`save`:** Atualiza estado; quando frente muda encerra a lotação corrente e insere a seguinte; registra histórico junto.
- **`matches`:** Procura versão/ação/motivo compatíveis na trilha para reconhecer repetição da transição.

### 4.6. JdbcEquipmentAccess

[JdbcEquipmentAccess.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentAccess.java)

Implementa leitura/lock de equipamento e frente corrente. lockActive também exige equipamento ativo para novos fluxos operacionais.

**Pontos de navegação na classe/contrato:** `lock`, `lockActive`, `current`, `missing`.

## 5. Regra e execução observável

FKs preservam referências; combinação fabricante/nome é única no esquema inicial. Equipamento referencia um modelo, sem copiar toda a árvore em cada operação.

**Exemplo para acompanhar no código:** Abrir uma ordem precisa da categoria elegível, não carregar todas as máquinas desse modelo.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V1__create_service_order_foundation.sql](../../../src/main/resources/db/migration/V1__create_service_order_foundation.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcEquipmentAccess.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentAccess.java) | 39 |
| [JdbcEquipmentRepository.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentRepository.java) | 119 |
| [JdbcFleetCatalogCommands.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcFleetCatalogCommands.java) | 37 |
| [JdbcFleetQueries.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcFleetQueries.java) | 28 |
| [JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | 36 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `equipmentCreationValidatesFleetAndFrontWithoutPartialAllocation`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
