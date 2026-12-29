# ordem_servico — Agregado de execução

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `serviceorders`. **Tabela aplicada:** `ordem_servico`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Identidade estável do trabalho com equipamento, autor e frente histórica; revisões guardam conteúdo.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `equipamento_id` | `uuid` | Não | Identidade do equipamento envolvido; não copiar sua árvore inteira para usar essa FK. |
| `frente_trabalho_id` | `uuid` | Não | Frente de contexto. Em fatos históricos/snapshots não deve ser substituída pela lotação atual. |
| `criada_por_id` | `uuid` | Não | Ator central que criou o fato. |
| `aberta_em` | `timestamptz` | Não | Instante de abertura, usado também em filtros e coortes. |
| `situacao` | `varchar` | Não | OPEN ou CANCELLED; execução concluída é representada pela revisão selada. |
| `versao` | `int8` | Não | Controle de concorrência do estado. Não confundir com número de revisão ou de publicação. |
| `motivo_cancelamento` | `text` | Sim | Justificativa de cancelamento; não apaga o registro. |
| `cancelada_em` | `timestamptz` | Sim | Instante do cancelamento; null enquanto não cancelado. |

## 3. Relações e identidade

Esta tabela referencia:

- `equipamento_id` → [equipamento.id](equipment.md).
- `frente_trabalho_id` → [frente_trabalho.id](work-front.md).
- `criada_por_id` → [usuario.id](user.md).

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [agendamento_ordem_servico.ordem_servico_id](service-order-schedule.md) → `ordem_servico.id`.
- [auditoria.ordem_servico_id](service-order-audit.md) → `ordem_servico.id`.
- [notificacao.ordem_servico_id](notification.md) → `ordem_servico.id`.
- [revisao_ordem_servico.ordem_servico_id](service-order-revision.md) → `ordem_servico.id`.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. OrderController

[OrderController.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/OrderController.java)

Recebe abertura/cancelamento e consulta ordens. search preserva array v1 e coloca metadados da página nos headers.

**Pontos de navegação na classe/contrato:** `create`, `get`, `history`, `list`, `cancel`.

### 4.2. OrderService

[OrderService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/OrderService.java)

Obtém ator/frente, reconhece replay de abertura e coordena cancelamento com versão. search autoriza e valida filtros antes da consulta SQL.

**Pontos de navegação na classe/contrato:** `create`, `get`, `history`, `search`, `cancel`.

- **`create`:** Bloqueia equipamento ativo, fixa frente e reconhece ID já usado apenas no contexto compatível de ator/equipamento.
- **`search`:** Exige frente e valida limite/offset/janela antes de delegar ao adaptador.
- **`cancel`:** Aplica a regra de cancelamento e exige sucesso da atualização condicional antes de registrar o fato.

### 4.3. ServiceOrder

[ServiceOrder.java](../../../src/main/java/com/asagitech/management/serviceorders/domain/ServiceOrder.java)

Protege cancelamento e versão no modelo da ordem. Não concentra a árvore de respostas e documentos.

**Pontos de navegação na classe/contrato:** `cancel`, `workFrontId`, `version`, `id`, `equipmentId`, `openedAt`, `status`, `cancellationReason`, `cancelledAt`.

### 4.4. OrderDetails

[OrderDetails.java](../../../src/main/java/com/asagitech/management/serviceorders/application/OrderDetails.java)

Projeção do estado da ordem; toDomain permite aplicar transições sem expor o adaptador JDBC como domínio.

**Pontos de navegação na classe/contrato:** `toDomain`.

### 4.5. OrderRepository

[OrderRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/application/OrderRepository.java)

Contrato de persistência e histórico da ordem. Não é um repositório genérico para qualquer tabela.

**Pontos de navegação na classe/contrato:** `history`, `lockEquipmentWorkFront`, `find`, `search`, `insert`, `cancel`, `recordEvent`.

### 4.6. JdbcOrderRepository

[JdbcOrderRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderRepository.java)

Grava ordem, cancelamento, auditoria e evento por portas. search usa filtros parametrizados e snapshot REPEATABLE_READ para total e página; history consulta revisões/eventos/NCs.

**Pontos de navegação na classe/contrato:** `lockEquipmentWorkFront`, `find`, `search`, `insert`, `cancel`, `recordEvent`, `history`, `map`.

- **`search`:** Usa os mesmos filtros parametrizados no total e nos itens em REPEATABLE_READ, evitando paginação antes do escopo.
- **`cancel`:** Atualiza somente a ordem OPEN na versão esperada; o número de linhas alteradas indica quem venceu a disputa.
- **`recordEvent`:** Insere auditoria e chama a porta da outbox na transação da operação, sem publicar diretamente no Kafka.

### 4.7. OrderPage

[OrderPage.java](../../../src/main/java/com/asagitech/management/serviceorders/application/OrderPage.java)

Transporta itens, total, limite e offset. hasNext compara os itens recebidos com o total, sem inferir total apenas do tamanho da página.

**Pontos de navegação na classe/contrato:** `hasNext`.

## 5. Regra e execução observável

Estado atual do enum é OPEN ou CANCELLED. Execução concluída decorre de revisão selada. Abertura tem replay contextual; cancelamento valida versão e motivo.

**Exemplo para acompanhar no código:** Duas chamadas de abertura com mesmo ID/ator/equipamento recuperam uma ordem; ID incompatível conflita.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V1__create_service_order_foundation.sql](../../../src/main/resources/db/migration/V1__create_service_order_foundation.sql).
- [V2__create_checklists_and_revisions.sql](../../../src/main/resources/db/migration/V2__create_checklists_and_revisions.sql).
- [V3__create_notification_inbox.sql](../../../src/main/resources/db/migration/V3__create_notification_inbox.sql).
- [V7__strengthen_history_and_rectification.sql](../../../src/main/resources/db/migration/V7__strengthen_history_and_rectification.sql).
- [V8__create_service_order_schedule.sql](../../../src/main/resources/db/migration/V8__create_service_order_schedule.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcDashboardQuery.java](../../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcDashboardQuery.java) | 45, 73, 100, 115, 127, 145, 156, 159 |
| [JdbcTreatmentRepository.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java) | 44, 63 |
| [JdbcNotificationInbox.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationInbox.java) | 39, 43 |
| [JdbcNotificationQueries.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationQueries.java) | 30, 45 |
| [JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | 35 |
| [JdbcDocumentSource.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcDocumentSource.java) | 23 |
| [JdbcOrderRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderRepository.java) | 37, 75, 81, 96, 114 |
| [JdbcOrderScheduling.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderScheduling.java) | 20, 25 |
| [JdbcRevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java) | 32, 39, 172 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `persistsOrderAndDeduplicatesRepeatedCreation`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
