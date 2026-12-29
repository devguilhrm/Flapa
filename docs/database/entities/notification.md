# notificacao — Entrega interna por destinatário

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `notifications`. **Tabela aplicada:** `notificacao`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Notificação privada vinculada à ordem e ao evento, com instante de leitura opcional.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `evento_id` | `uuid` | Não | Identidade original do evento; não pressupor uma FK se o DBML não a declara. |
| `destinatario_id` | `uuid` | Não | Usuário destinatário da notificação privada. |
| `ordem_servico_id` | `uuid` | Não | Ordem estável relacionada ao registro. |
| `tipo` | `varchar` | Não | Tipo da operação/notificação, conforme seu protocolo. |
| `criada_em` | `timestamptz` | Não | Instante central de criação. |
| `lida_em` | `timestamptz` | Sim | Primeira leitura; null significa que ainda não houve marcação. |

## 3. Relações e identidade

Esta tabela referencia:

- `ordem_servico_id` → [ordem_servico.id](service-order.md).
- `destinatario_id` → [usuario.id](user.md).

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. NotificationListener

[NotificationListener.java](../../../src/main/java/com/asagitech/management/notifications/adapters/in/kafka/NotificationListener.java)

Traduz mensagem Kafka para NotificationEvent e chama a inbox. O resultado persistido precisa anteceder a confirmação do processamento.

**Pontos de navegação na classe/contrato:** `receive`.

### 4.2. JdbcNotificationInbox

[JdbcNotificationInbox.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationInbox.java)

Marca evento processado e insere notificações na mesma transação. UNION e constraints deduplicam candidatos ainda ativos e associados à frente.

**Pontos de navegação na classe/contrato:** `receive`, `gen_random_uuid`.

- **`receive`:** Tenta inserir consumidor/evento; duplicidade encerra o processamento. Se novo, cria notificações para candidatos ativos/autorizados na mesma transação.

### 4.3. NotificationController

[NotificationController.java](../../../src/main/java/com/asagitech/management/notifications/adapters/in/http/NotificationController.java)

Expõe notificações privadas e marcação de leitura. Exige o ator autenticado, não um destinatário arbitrário no filtro.

**Pontos de navegação na classe/contrato:** `list`, `read`.

### 4.4. NotificationQueries

[NotificationQueries.java](../../../src/main/java/com/asagitech/management/notifications/application/NotificationQueries.java)

Porta de lista/leitura de notificações. Não é um serviço de envio push.

**Pontos de navegação na classe/contrato:** `list`, `markRead`.

### 4.5. JdbcNotificationQueries

[JdbcNotificationQueries.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationQueries.java)

Filtra destinatário e associação atual à frente; markRead usa coalesce para preservar o primeiro instante de leitura.

**Pontos de navegação na classe/contrato:** `list`, `markRead`, `exists`.

- **`list`:** Exige destinatário e vínculo atual à frente da ordem, com limite/offset.
- **`markRead`:** Atualiza por destinatário autorizado usando coalesce, preservando o primeiro instante de leitura.

### 4.6. NotificationResponses

[NotificationResponses.java](../../../src/main/java/com/asagitech/management/notifications/adapters/in/http/NotificationResponses.java)

Records HTTP de notificação; readAt pode ser null. Não confundir com a tabela de inbox ou o envelope Kafka.

## 5. Regra e execução observável

Unicidade evento/destinatário; candidatos precisam estar ativos/autorizados. markRead preserva leitura original. Linha não comprova entrega push.

**Exemplo para acompanhar no código:** Ator e criador da ordem podem ser a mesma pessoa; UNION e unicidade evitam duplicar destinatário.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V3__create_notification_inbox.sql](../../../src/main/resources/db/migration/V3__create_notification_inbox.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcNotificationInbox.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationInbox.java) | 37 |
| [JdbcNotificationQueries.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationQueries.java) | 30, 44 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `kafkaDeliversOnceWhenTheSameEventIsReplayed`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
