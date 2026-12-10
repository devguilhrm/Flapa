# dispositivo — Propriedade do cliente offline

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `synchronization`. **Tabela aplicada:** `dispositivo`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Identifica dispositivo do usuário e sua eventual revogação. Não armazena a fila Room do Android.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `usuario_id` | `uuid` | Não | Referência ao usuário associado; vínculo não representa login de sessão. |
| `descricao` | `varchar` | Não | Texto descritivo do conceito/fato desta linha. |
| `revogado_em` | `timestamptz` | Sim | Revogação do dispositivo; null permite avaliar propriedade ativa. |

## 3. Relações e identidade

Esta tabela referencia:

- `usuario_id` → [usuario.id](user.md).

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [operacao_sincronizacao.dispositivo_id](sync-operation.md) → `dispositivo.id`.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. SyncController

[SyncController.java](../../../src/main/java/com/asagitech/management/synchronization/adapters/in/http/SyncController.java)

Recebe dispositivo e envelope de operação; serializa payload para o protocolo. HTTP 200 devolve recibo cujo state ainda precisa ser avaliado.

**Pontos de navegação na classe/contrato:** `register`, `apply`, `canonical`.

### 4.2. SyncOperations

[SyncOperations.java](../../../src/main/java/com/asagitech/management/synchronization/api/SyncOperations.java)

Contrato de registro e aplicação com Receipt. Não equivale ao armazenamento local no Android.

**Pontos de navegação na classe/contrato:** `register`, `apply`.

### 4.3. SyncService

[SyncService.java](../../../src/main/java/com/asagitech/management/synchronization/application/SyncService.java)

Coordena propriedade do dispositivo, hash, dependência, replay e transação externa do recibo. Savepoint do comando permite registrar rejeição sem confirmar mudanças inválidas.

**Pontos de navegação na classe/contrato:** `register`, `apply`.

- **`register`:** Registra e verifica propriedade dentro da transação.
- **`apply`:** Bloqueia dispositivo, compara recibo/hash, confere dependência e executa o negócio com savepoint; só depois grava resultado terminal.

### 4.4. SyncStore

[SyncStore.java](../../../src/main/java/com/asagitech/management/synchronization/application/SyncStore.java)

Porta do protocolo: proprietário, recibos, dependência aplicada e gravação. Não executa o negócio da ordem.

**Pontos de navegação na classe/contrato:** `register`, `lockOwner`, `find`, `applied`, `save`.

### 4.5. JdbcSyncStore

[JdbcSyncStore.java](../../../src/main/java/com/asagitech/management/synchronization/adapters/out/persistence/JdbcSyncStore.java)

Registra dispositivo, bloqueia proprietário não revogado e lê/grava recibos. find usa a chave composta; applied exige estado APPLIED no mesmo dispositivo.

**Pontos de navegação na classe/contrato:** `register`, `lockOwner`, `find`, `applied`, `save`.

- **`lockOwner`:** Consulta dispositivo não revogado com FOR UPDATE e compara usuário autenticado.
- **`find`:** Busca recibo pela chave dispositivo/operação, sem executar comando outra vez.
- **`applied`:** Confere se a dependência terminou APPLIED no mesmo dispositivo.
- **`save`:** Persiste payload, dependência, hash, estado e resultado para sobreviver a ACK perdido.

## 5. Regra e execução observável

lockOwner exige proprietário autenticado, não revogado, e serializa operações do dispositivo. API atual registra, mas não oferece comando administrativo de revogação.

**Exemplo para acompanhar no código:** Reusar um UUID de dispositivo de outro usuário não transfere propriedade; recebimento precisa recusar.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V5__create_offline_operations.sql](../../../src/main/resources/db/migration/V5__create_offline_operations.sql).
- [V10__preserve_offline_operation_content.sql](../../../src/main/resources/db/migration/V10__preserve_offline_operation_content.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [SyncController.java](../../../src/main/java/com/asagitech/management/synchronization/adapters/in/http/SyncController.java) | 38 |
| [JdbcSyncStore.java](../../../src/main/java/com/asagitech/management/synchronization/adapters/out/persistence/JdbcSyncStore.java) | 25, 33 |
| [SyncStore.java](../../../src/main/java/com/asagitech/management/synchronization/application/SyncStore.java) | 8 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `syncReturnsDurableReceiptAfterLostAcknowledgement`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
