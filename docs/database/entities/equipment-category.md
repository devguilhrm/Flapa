# categoria_equipamento — Classificação de compatibilidade

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `fleet`. **Tabela aplicada:** `categoria_equipamento`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Categoria do modelo de equipamento e critério de elegibilidade do checklist.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `nome` | `varchar` | Não | Nome legível do conceito; a identidade relacional é dada pela chave, não pelo rótulo. |

## 3. Relações e identidade

Não há FK de saída declarada no modelo aplicado para esta tabela. Isso não dispensa a validação de contexto do caso de uso.

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [modelo_checklist.categoria_id](checklist-model.md) → `categoria_equipamento.id`.
- [modelo_equipamento.categoria_id](equipment-model.md) → `categoria_equipamento.id`.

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

### 4.4. JdbcEquipmentAccess

[JdbcEquipmentAccess.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentAccess.java)

Implementa leitura/lock de equipamento e frente corrente. lockActive também exige equipamento ativo para novos fluxos operacionais.

**Pontos de navegação na classe/contrato:** `lock`, `lockActive`, `current`, `missing`.

### 4.5. ChecklistDefinition

[ChecklistDefinition.java](../../../src/main/java/com/asagitech/management/checklists/api/ChecklistDefinition.java)

Contrato consumido por Execução para elegibilidade e regras dos itens. Não entrega o agregado de publicação para outro módulo alterar.

**Pontos de navegação na classe/contrato:** `eligible`, `items`.

### 4.6. JdbcChecklistDefinition

[JdbcChecklistDefinition.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistDefinition.java)

Consulta publicação/categoria e as regras de itens. Leitura de itens também atende versões arquivadas preservadas por revisões antigas.

**Pontos de navegação na classe/contrato:** `eligible`, `items`.

## 5. Regra e execução observável

Modelo e checklist apontam para a categoria. ChecklistDefinition verifica compatibilidade; apenas existir uma versão publicada não a torna adequada a qualquer máquina.

**Exemplo para acompanhar no código:** Um formulário publicado para outra categoria não deve criar a revisão inicial desse equipamento.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V1__create_service_order_foundation.sql](../../../src/main/resources/db/migration/V1__create_service_order_foundation.sql).
- [V2__create_checklists_and_revisions.sql](../../../src/main/resources/db/migration/V2__create_checklists_and_revisions.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcEquipmentRepository.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentRepository.java) | 116 |
| [JdbcFleetCatalogCommands.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcFleetCatalogCommands.java) | 31 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `savesRevisionAnswersAndRejectsWrongChecklistItem`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
