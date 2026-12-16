# historico_equipamento — Registro auditável

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `fleet`. **Tabela aplicada:** `historico_equipamento`. Esta página descreve o estado real, não o modelo alvo futuro.

A V27 acrescenta o valor auditado de disponibilidade ou operação conforme a ação. O check exige que o valor corresponda ao eixo declarado. Eventos de cadastro, lotação e situação patrimonial conservam ambos os campos nulos.

## 1. O que esta linha representa

Guarda ação, ator, motivo, versão e horário da transição de equipamento; também apoia reconhecimento de replay.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `equipamento_id` | `uuid` | Não | Identidade do equipamento envolvido; não copiar sua árvore inteira para usar essa FK. |
| `ator_id` | `uuid` | Não | Usuário autenticado responsável pelo fato registrado. |
| `acao` | `varchar` | Não | Tipo da ação registrada na trilha. |
| `motivo` | `text` | Sim | Justificativa da operação, opcional ou obrigatória conforme a transição. |
| `versao` | `int8` | Não | Controle de concorrência do estado. Não confundir com número de revisão ou de publicação. |
| `ocorrido_em` | `timestamptz` | Não | Instante central do fato registrado. |

## 3. Relações e identidade

Esta tabela referencia:

- `equipamento_id` → [equipamento.id](equipment.md).
- `ator_id` → [usuario.id](user.md).

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. EquipmentController

[EquipmentController.java](../../../src/main/java/com/asagitech/management/fleet/adapters/in/http/EquipmentController.java)

Expõe detalhe, referências, edição, transferência, baixa e histórico. Não altera a lotação por uma chamada SQL direta no controller.

**Pontos de navegação na classe/contrato:** `references`, `audit`, `get`, `history`, `edit`, `transfer`, `deactivate`.

### 4.2. EquipmentService

[EquipmentService.java](../../../src/main/java/com/asagitech/management/fleet/application/EquipmentService.java)

Coordena autorização, locks, versão, replay e persistência. Transferência exige origem e destino; tempo vem do Clock injetado.

**Pontos de navegação na classe/contrato:** `create`, `get`, `audit`, `references`, `authorized`, `history`, `edit`, `transfer`, `deactivate`.

- **`create`:** Coordena identidade de cadastro, acesso inicial e gravação consistente de equipamento/lotação/histórico.
- **`transfer`:** Autoriza origem/destino, verifica replay/versão e persiste o estado seguinte sem alterar ordens históricas.
- **`deactivate`:** Exige motivo e versão, preservando dados anteriores; não cancela automaticamente todas as ordens e reservas.
- **`history`:** Consulta lotações autorizadas; audit é a trilha das ações, portanto os dois métodos não são sinônimos.

### 4.3. EquipmentRepository

[EquipmentRepository.java](../../../src/main/java/com/asagitech/management/fleet/application/EquipmentRepository.java)

Porta para estado do equipamento, lotações, referências e trilha. Allocation é projeção de leitura, não comando de transferência.

**Pontos de navegação na classe/contrato:** `find`, `matches`, `insert`, `save`, `allocations`, `history`, `references`.

### 4.4. JdbcEquipmentRepository

[JdbcEquipmentRepository.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentRepository.java)

find carrega o estado com a lotação aberta; insert cria equipamento/lotação/histórico; save troca lotação quando a frente muda e grava a trilha. matches ajuda a reconhecer reenvio.

**Pontos de navegação na classe/contrato:** `matches`, `find`, `insert`, `save`, `allocate`, `history`, `allocations`, `references`.

- **`find`:** Se solicitado, bloqueia a máquina antes de projetar Equipment com a frente da lotação aberta.
- **`save`:** Atualiza estado; quando frente muda encerra a lotação corrente e insere a seguinte; registra histórico junto.
- **`matches`:** Procura versão/ação/motivo compatíveis na trilha para reconhecer repetição da transição.

## 5. Regra e execução observável

Uma versão por equipamento no histórico; trigger impede update/delete. Não é log descartável nem fonte para criar uma segunda escrita no equipamento.

**Exemplo para acompanhar no código:** Reenvio idêntico de uma baixa recupera o resultado e não acrescenta uma segunda baixa ao histórico.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V11__equipment_lifecycle.sql](../../../src/main/resources/db/migration/V11__equipment_lifecycle.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcEquipmentRepository.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentRepository.java) | 24, 84, 105 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `editsEquipmentAtomicallyAndReplaysTheSameVersion`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
