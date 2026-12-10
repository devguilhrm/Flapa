# evento_processado — Deduplicação de consumo

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `notifications`. **Tabela aplicada:** `evento_processado`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Registra que um consumidor confirmou o processamento de um ID de evento, sem copiar o estado do agregado.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `consumidor` | `varchar` | Não | Nome lógico que delimita deduplicação da inbox. |
| `evento_id` | `uuid` | Não | Identidade original do evento; não pressupor uma FK se o DBML não a declara. |
| `processado_em` | `timestamptz` | Não | Instante de confirmação do processamento local. |

## 3. Relações e identidade

Não há FK de saída declarada no modelo aplicado para esta tabela. Isso não dispensa a validação de contexto do caso de uso.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. NotificationListener

[NotificationListener.java](../../../src/main/java/com/asagitech/management/notifications/adapters/in/kafka/NotificationListener.java)

Traduz mensagem Kafka para NotificationEvent e chama a inbox. O resultado persistido precisa anteceder a confirmação do processamento.

**Pontos de navegação na classe/contrato:** `receive`.

### 4.2. NotificationInbox

[NotificationInbox.java](../../../src/main/java/com/asagitech/management/notifications/application/NotificationInbox.java)

Porta do processamento idempotente de notificação; o broker não substitui a deduplicação de negócio.

**Pontos de navegação na classe/contrato:** `receive`.

### 4.3. NotificationEvent

[NotificationEvent.java](../../../src/main/java/com/asagitech/management/notifications/application/NotificationEvent.java)

Dados do fato necessários à distribuição, incluindo identidade original do evento. Não é um comando para executar a ordem novamente.

### 4.4. JdbcNotificationInbox

[JdbcNotificationInbox.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationInbox.java)

Marca evento processado e insere notificações na mesma transação. UNION e constraints deduplicam candidatos ainda ativos e associados à frente.

**Pontos de navegação na classe/contrato:** `receive`, `gen_random_uuid`.

- **`receive`:** Tenta inserir consumidor/evento; duplicidade encerra o processamento. Se novo, cria notificações para candidatos ativos/autorizados na mesma transação.

### 4.5. NotificationConfiguration

[NotificationConfiguration.java](../../../src/main/java/com/asagitech/management/notifications/configuration/NotificationConfiguration.java)

Conecta o processamento Kafka, retry e DLT quando habilitado. Entrega push externa não é implementada por essa configuração.

**Pontos de navegação na classe/contrato:** `notificationErrorHandler`.

## 5. Regra e execução observável

Chave consumidor/evento. Inbox e notificações são gravadas na mesma transação; falha não pode deixar marca de processado sem as notificações.

**Exemplo para acompanhar no código:** Reentregar o mesmo evento deve encontrar a chave e não gerar novas notificações.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V3__create_notification_inbox.sql](../../../src/main/resources/db/migration/V3__create_notification_inbox.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcNotificationInbox.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationInbox.java) | 30 |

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
