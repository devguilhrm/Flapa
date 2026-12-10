# evento_saida — Transporte durável

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `platform`. **Tabela aplicada:** `evento_saida`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Envelope persistido junto do negócio para publicação posterior. Relay pertence a notificações; append é contrato técnico comum.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `tipo_evento` | `varchar` | Não | Nome do fato emitido. |
| `versao_esquema` | `int4` | Não | Versão do envelope do evento; distinta da versão de estado. |
| `agregado_id` | `uuid` | Não | Agregado que fornece a chave de ordenação de publicação. |
| `versao_agregado` | `int8` | Não | Versão associada à emissão/trilha, não versão do esquema JSON. |
| `conteudo` | `jsonb` | Não | Envelope JSONB do fato, com identidade preservada para publicação/replay. |
| `criado_em` | `timestamptz` | Não | Instante de criação do envelope durável. |
| `publicado_em` | `timestamptz` | Sim | ACK de publicação registrado; null significa pendência do relay. |
| `tentativas` | `int4` | Não | Número de tentativas registradas pelo publicador. |

## 3. Relações e identidade

Não há FK de saída declarada no modelo aplicado para esta tabela. Isso não dispensa a validação de contexto do caso de uso.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. EventOutbox

[EventOutbox.java](../../../src/main/java/com/asagitech/management/platform/api/EventOutbox.java)

Contrato técnico de append durável, usado no commit do fato. Não envia diretamente ao broker.

**Pontos de navegação na classe/contrato:** `append`.

### 4.2. JdbcEventOutbox

[JdbcEventOutbox.java](../../../src/main/java/com/asagitech/management/platform/adapters/out/persistence/JdbcEventOutbox.java)

Persiste envelope/evento na outbox. Sua posição na transação evita notificar um fato que sofreu rollback.

**Pontos de navegação na classe/contrato:** `append`.

### 4.3. NotificationPublisher

[NotificationPublisher.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/kafka/NotificationPublisher.java)

Seleciona o primeiro pendente por agregado com SKIP LOCKED, publica com chave de agregado e registra tentativas/ACK. ACK perdido pode produzir repetição.

**Pontos de navegação na classe/contrato:** `publishPending`.

- **`publishPending`:** Seleciona primeiro evento pendente por agregado, aguarda ACK e atualiza tentativa/publicação; falha de ACK mantém o evento elegível para retry.

### 4.4. DatabaseTransactions

[DatabaseTransactions.java](../../../src/main/java/com/asagitech/management/platform/configuration/DatabaseTransactions.java)

Implementa TransactionRunner com TransactionTemplate/NESTED. Sem transação anterior abre a operação; dentro dela pode usar savepoint.

## 5. Regra e execução observável

ID de evento e identidade agregado/versão; primeiro pendente por agregado antes dos seguintes. Publicação pode repetir após ACK perdido; conteúdo não deve ser recriado com outro ID no replay.

**Exemplo para acompanhar no código:** Kafka fora do ar mantém evento no banco; tentativas aumentam sem marcar publicação como concluída.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V1__create_service_order_foundation.sql](../../../src/main/resources/db/migration/V1__create_service_order_foundation.sql).
- [V3__create_notification_inbox.sql](../../../src/main/resources/db/migration/V3__create_notification_inbox.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [NotificationPublisher.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/kafka/NotificationPublisher.java) | 40, 41, 54, 63 |
| [JdbcEventOutbox.java](../../../src/main/java/com/asagitech/management/platform/adapters/out/persistence/JdbcEventOutbox.java) | 23 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `failedBrokerDeliveryPreservesDurableOutboxForRetry`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
