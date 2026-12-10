# operacao_sincronizacao — Recibo e identidade duráveis

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `synchronization`. **Tabela aplicada:** `operacao_sincronizacao`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Mantém comando, hash, dependência e resultado central após envio offline.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `dispositivo_id` | `uuid` | Não | Dispositivo proprietário que delimita o espaço de operações. |
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `tipo` | `varchar` | Não | Tipo da operação/notificação, conforme seu protocolo. |
| `hash_conteudo` | `bpchar` | Não | Identidade do conteúdo confirmado ou da operação deduplicada, conforme a tabela. |
| `situacao` | `varchar` | Não | APPLIED, CONFLICT ou REJECTED; HTTP 200 não basta para interpretar o resultado. |
| `resultado` | `text` | Não | Resultado persistido; no sync é string JSON, na decisão é APPROVED/REJECTED. |
| `recebida_em` | `timestamptz` | Não | Instante central do recebimento/registro. |
| `conteudo` | `text` | Sim | Payload imutável das novas operações a partir da V10; legado anterior pode ser null. |
| `dependencia_id` | `uuid` | Sim | Operação anterior exigida; deve estar aplicada no mesmo dispositivo. |

## 3. Relações e identidade

Esta tabela referencia:

- `dispositivo_id` → [dispositivo.id](device.md).

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. SyncController

[SyncController.java](../../../src/main/java/com/asagitech/management/synchronization/adapters/in/http/SyncController.java)

Recebe dispositivo e envelope de operação; serializa payload para o protocolo. HTTP 200 devolve recibo cujo state ainda precisa ser avaliado.

**Pontos de navegação na classe/contrato:** `register`, `apply`, `canonical`.

### 4.2. SyncService

[SyncService.java](../../../src/main/java/com/asagitech/management/synchronization/application/SyncService.java)

Coordena propriedade do dispositivo, hash, dependência, replay e transação externa do recibo. Savepoint do comando permite registrar rejeição sem confirmar mudanças inválidas.

**Pontos de navegação na classe/contrato:** `register`, `apply`.

- **`register`:** Registra e verifica propriedade dentro da transação.
- **`apply`:** Bloqueia dispositivo, compara recibo/hash, confere dependência e executa o negócio com savepoint; só depois grava resultado terminal.

### 4.3. OfflineOperation

[OfflineOperation.java](../../../src/main/java/com/asagitech/management/synchronization/domain/OfflineOperation.java)

Mantém identidade, conteúdo e dependência e rejeita reutilização incompatível. Não substitui a fila local persistente de um cliente real.

**Pontos de navegação na classe/contrato:** `requireSameContent`, `requireDependency`.

### 4.4. OperationCodec

[OperationCodec.java](../../../src/main/java/com/asagitech/management/synchronization/application/OperationCodec.java)

Fronteira para hash/serialização de resultado de erro. Mantém detalhes de JSON fora do fluxo central de sincronização.

**Pontos de navegação na classe/contrato:** `hash`, `failure`.

### 4.5. JsonOperationCodec

[JsonOperationCodec.java](../../../src/main/java/com/asagitech/management/synchronization/adapters/out/json/JsonOperationCodec.java)

Calcula identidade do envelope incluindo tipo/payload/dependência e serializa falhas. Mudar a canonização sem versionar quebraria replays.

**Pontos de navegação na classe/contrato:** `hash`, `failure`.

### 4.6. SyncStore

[SyncStore.java](../../../src/main/java/com/asagitech/management/synchronization/application/SyncStore.java)

Porta do protocolo: proprietário, recibos, dependência aplicada e gravação. Não executa o negócio da ordem.

**Pontos de navegação na classe/contrato:** `register`, `lockOwner`, `find`, `applied`, `save`.

### 4.7. JdbcSyncStore

[JdbcSyncStore.java](../../../src/main/java/com/asagitech/management/synchronization/adapters/out/persistence/JdbcSyncStore.java)

Registra dispositivo, bloqueia proprietário não revogado e lê/grava recibos. find usa a chave composta; applied exige estado APPLIED no mesmo dispositivo.

**Pontos de navegação na classe/contrato:** `register`, `lockOwner`, `find`, `applied`, `save`.

- **`lockOwner`:** Consulta dispositivo não revogado com FOR UPDATE e compara usuário autenticado.
- **`find`:** Busca recibo pela chave dispositivo/operação, sem executar comando outra vez.
- **`applied`:** Confere se a dependência terminou APPLIED no mesmo dispositivo.
- **`save`:** Persiste payload, dependência, hash, estado e resultado para sobreviver a ACK perdido.

## 5. Regra e execução observável

Chave dispositivo/operação; V10 impede mutação e exige payload nas novas linhas. APPLIED recupera recibo após reautorizar; corpo diferente conflita.

**Exemplo para acompanhar no código:** ACK perdido depois do commit permite retry do mesmo comando sem duplicar a ordem.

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
| [JdbcSyncStore.java](../../../src/main/java/com/asagitech/management/synchronization/adapters/out/persistence/JdbcSyncStore.java) | 44, 57, 68 |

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
