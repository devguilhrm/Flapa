# resposta_ordem_servico — Filho da revisão

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `serviceorders`. **Tabela aplicada:** `resposta_ordem_servico`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Representa condição e observação de um item específico na execução. Não é uma publicação do checklist.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `revisao_id` | `uuid` | Não | Revisão específica do conteúdo, diferente da identidade da ordem. |
| `item_id` | `uuid` | Não | Item publicado da pergunta respondida. |
| `condicao` | `varchar` | Não | CONFORMING, NONCONFORMING ou NOT_APPLICABLE conforme o contrato de resposta. |
| `observacao` | `text` | Não | Texto da resposta/decisão/histórico; a regra de obrigatoriedade depende desse contexto. |
| `respondida_em` | `timestamptz` | Não | Instante central de gravação da resposta. |

## 3. Relações e identidade

Esta tabela referencia:

- `item_id` → [item_checklist.id](checklist-item.md).
- `revisao_id` → [revisao_ordem_servico.id](service-order-revision.md).

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [evidencia_resposta.resposta_id](answer-evidence.md) → `resposta_ordem_servico.id`.
- [nao_conformidade.resposta_origem_id](nonconformity.md) → `resposta_ordem_servico.id`.
- [nao_conformidade_revisao.resposta_id](nonconformity-revision-link.md) → `resposta_ordem_servico.id`.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. RevisionController

[RevisionController.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/RevisionController.java)

Recebe criação, retificação, lote e consultas da revisão. DTO HTTP não é autorização para editar qualquer propriedade persistida.

**Pontos de navegação na classe/contrato:** `create`, `rectify`, `get`, `save`, `content`, `pending`.

### 4.2. RevisionService

[RevisionService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/RevisionService.java)

Coordena versão fixa de checklist, autorização via ordem, retificação, lote, conteúdo e pendências. É o fluxo compartilhado com comandos offline.

**Pontos de navegação na classe/contrato:** `create`, `rectify`, `get`, `save`, `content`, `pending`.

- **`create`:** Relaciona ordem e versão elegível, respeitando a identidade da primeira revisão.
- **`rectify`:** Autoriza origem e cria novo rascunho preservando revisão anterior e motivo.
- **`save`:** Valida lote/versão e coordena respostas e incremento de conteúdo como uma operação.
- **`pending`:** Compara regras do formulário, respostas e evidências aceitas para produzir motivos impeditivos.

### 4.3. Revision

[Revision.java](../../../src/main/java/com/asagitech/management/serviceorders/domain/Revision.java)

Protege estado DRAFT/SEALED, versão, validação de respostas, selagem e confirmação do hash. Finding/Response são representações de seu comportamento, não tabelas JPA.

**Pontos de navegação na classe/contrato:** `requireEditable`, `validateAnswers`, `requireSealable`, `confirm`, `requireRectifiable`.

### 4.4. ChecklistCompletion

[ChecklistCompletion.java](../../../src/main/java/com/asagitech/management/serviceorders/domain/ChecklistCompletion.java)

Calcula impedimentos por item. Resposta obrigatória, NA, observação e foto não são substituídos por um percentual visual de preenchimento.

**Pontos de navegação na classe/contrato:** `pending`.

### 4.5. RevisionRepository

[RevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/application/RevisionRepository.java)

Porta de revisões, respostas, regras e evidências. Mantém SQL e bytes do banco fora da decisão de transição.

**Pontos de navegação na classe/contrato:** `content`, `rectify`, `create`, `get`, `lock`, `items`, `answers`, `saveAnswers`, `incrementVersion`, `addEvidence`, `evidence`, `evidenceExists`.

### 4.6. JdbcRevisionRepository

[JdbcRevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java)

Cria/copia revisões, carrega regras/respostas, grava lote e evidência e incrementa versão. content projeta perguntas/arquivos/achados; evidence recupera bytes pelo vínculo preservado.

**Pontos de navegação na classe/contrato:** `create`, `rectify`, `gen_random_uuid`, `get`, `lock`, `items`, `answers`, `saveAnswers`, `incrementVersion`, `evidenceExists`, `addEvidence`, `content`, `evidence`.

- **`lock`:** Usa a ordem pai/revisão para coordenar alterações concorrentes conforme o protocolo do módulo.
- **`saveAnswers`:** Materializa apenas o lote enviado; a transação e as guardas do caso de uso impedem aceite parcial.
- **`incrementVersion`:** Registra que o conteúdo mudou, mesmo quando a alteração foi em um filho.
- **`content`:** Lê perguntas da versão fixa, metadados de evidência e achados vinculados; não substitui download de bytes.

## 5. Regra e execução observável

Par revisão/item único; trigger protege compatibilidade e revisão editável. Lote grava ou desfaz o conjunto; respostas não enviadas são preservadas.

**Exemplo para acompanhar no código:** Um lote que contém um item válido e outro de versão errada não deve confirmar apenas o primeiro.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V2__create_checklists_and_revisions.sql](../../../src/main/resources/db/migration/V2__create_checklists_and_revisions.sql).
- [V4__create_completion_and_nonconformities.sql](../../../src/main/resources/db/migration/V4__create_completion_and_nonconformities.sql).
- [V7__strengthen_history_and_rectification.sql](../../../src/main/resources/db/migration/V7__strengthen_history_and_rectification.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcDashboardQuery.java](../../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcDashboardQuery.java) | 50, 54, 72, 99, 126, 158 |
| [JdbcNonconformityRegistration.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcNonconformityRegistration.java) | 32, 57, 73 |
| [JdbcTreatmentRepository.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java) | 43, 62, 177 |
| [JdbcNotificationInbox.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationInbox.java) | 40 |
| [JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | 63, 76, 145 |
| [JdbcOrderRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderRepository.java) | 156 |
| [JdbcRevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java) | 111, 112, 120, 121, 132, 204, 226, 256, 287, 296, 308 |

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
