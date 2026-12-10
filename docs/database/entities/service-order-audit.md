# auditoria — Trilha da ordem

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `serviceorders`. **Tabela aplicada:** `auditoria`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Registra ações da ordem, ator, versão e instante. Não é toda a trilha de todas as entidades do sistema.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `ator_id` | `uuid` | Não | Usuário autenticado responsável pelo fato registrado. |
| `ordem_servico_id` | `uuid` | Não | Ordem estável relacionada ao registro. |
| `acao` | `varchar` | Não | Tipo da ação registrada na trilha. |
| `versao_agregado` | `int8` | Não | Versão associada à emissão/trilha, não versão do esquema JSON. |
| `ocorrido_em` | `timestamptz` | Não | Instante central do fato registrado. |

## 3. Relações e identidade

Esta tabela referencia:

- `ordem_servico_id` → [ordem_servico.id](service-order.md).
- `ator_id` → [usuario.id](user.md).

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. OrderService

[OrderService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/OrderService.java)

Obtém ator/frente, reconhece replay de abertura e coordena cancelamento com versão. search autoriza e valida filtros antes da consulta SQL.

**Pontos de navegação na classe/contrato:** `create`, `get`, `history`, `search`, `cancel`.

- **`create`:** Bloqueia equipamento ativo, fixa frente e reconhece ID já usado apenas no contexto compatível de ator/equipamento.
- **`search`:** Exige frente e valida limite/offset/janela antes de delegar ao adaptador.
- **`cancel`:** Aplica a regra de cancelamento e exige sucesso da atualização condicional antes de registrar o fato.

### 4.2. OrderRepository

[OrderRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/application/OrderRepository.java)

Contrato de persistência e histórico da ordem. Não é um repositório genérico para qualquer tabela.

**Pontos de navegação na classe/contrato:** `history`, `lockEquipmentWorkFront`, `find`, `search`, `insert`, `cancel`, `recordEvent`.

### 4.3. JdbcOrderRepository

[JdbcOrderRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderRepository.java)

Grava ordem, cancelamento, auditoria e evento por portas. search usa filtros parametrizados e snapshot REPEATABLE_READ para total e página; history consulta revisões/eventos/NCs.

**Pontos de navegação na classe/contrato:** `lockEquipmentWorkFront`, `find`, `search`, `insert`, `cancel`, `recordEvent`, `history`, `map`.

- **`search`:** Usa os mesmos filtros parametrizados no total e nos itens em REPEATABLE_READ, evitando paginação antes do escopo.
- **`cancel`:** Atualiza somente a ordem OPEN na versão esperada; o número de linhas alteradas indica quem venceu a disputa.
- **`recordEvent`:** Insere auditoria e chama a porta da outbox na transação da operação, sem publicar diretamente no Kafka.

### 4.4. EventOutbox

[EventOutbox.java](../../../src/main/java/com/asagitech/management/platform/api/EventOutbox.java)

Contrato técnico de append durável, usado no commit do fato. Não envia diretamente ao broker.

**Pontos de navegação na classe/contrato:** `append`.

### 4.5. JdbcEventOutbox

[JdbcEventOutbox.java](../../../src/main/java/com/asagitech/management/platform/adapters/out/persistence/JdbcEventOutbox.java)

Persiste envelope/evento na outbox. Sua posição na transação evita notificar um fato que sofreu rollback.

**Pontos de navegação na classe/contrato:** `append`.

## 5. Regra e execução observável

Gravação acompanha a operação e o evento de saída. Trigger impede alteração/exclusão; histórico de NC e equipamento tem tabelas próprias.

**Exemplo para acompanhar no código:** Cancelamento concorrente não pode produzir dois eventos de cancelamento aceitos para a mesma versão.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V1__create_service_order_foundation.sql](../../../src/main/resources/db/migration/V1__create_service_order_foundation.sql).
- [V9__preserve_treatment_and_sealing_identity.sql](../../../src/main/resources/db/migration/V9__preserve_treatment_and_sealing_identity.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcOrderRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderRepository.java) | 129, 150 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `concurrentCancellationsCommitOnlyOneChange`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
