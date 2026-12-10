# revisao_ordem_servico — Agregado de conteúdo

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `serviceorders`. **Tabela aplicada:** `revisao_ordem_servico`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Liga a ordem ao formulário fixado, contém estado, versão, origem de retificação e manifesto após selagem.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `ordem_servico_id` | `uuid` | Não | Ordem estável relacionada ao registro. |
| `versao_checklist_id` | `uuid` | Não | Versão fixa do formulário utilizada pela revisão. |
| `numero` | `int4` | Não | Ordinal dentro do pai; não substitui a identidade UUID. |
| `situacao` | `varchar` | Não | DRAFT ou SEALED; retificação cria outra revisão DRAFT. |
| `versao` | `int8` | Não | Controle de concorrência do estado. Não confundir com número de revisão ou de publicação. |
| `criada_por_id` | `uuid` | Não | Ator central que criou o fato. |
| `criada_em` | `timestamptz` | Não | Instante central de criação. |
| `selada_em` | `timestamptz` | Sim | Instante da selagem, ausente durante rascunho. |
| `manifesto` | `text` | Sim | Conteúdo determinístico preservado na selagem. |
| `sha256` | `bpchar` | Sim | Digest SHA-256 do conteúdo definido pelo fluxo desta tabela; não prova identidade certificada. |
| `revisao_origem_id` | `uuid` | Sim | Revisão anterior que motivou a retificação. |
| `motivo_retificacao` | `text` | Sim | Justificativa preservada da nova revisão. |
| `selada_por_id` | `uuid` | Sim | Ator que selou; coluna adicionada pela evolução histórica do esquema. |

## 3. Relações e identidade

Esta tabela referencia:

- `ordem_servico_id` → [ordem_servico.id](service-order.md).
- `revisao_origem_id` → [revisao_ordem_servico.id](service-order-revision.md).
- `criada_por_id` → [usuario.id](user.md).
- `selada_por_id` → [usuario.id](user.md).
- `versao_checklist_id` → [versao_checklist.id](checklist-version.md).

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [confirmacao_manifesto.revisao_id](manifest-confirmation.md) → `revisao_ordem_servico.id`.
- [relatorio_ordem_servico.revisao_id](service-order-report.md) → `revisao_ordem_servico.id`.
- [resposta_ordem_servico.revisao_id](service-order-answer.md) → `revisao_ordem_servico.id`.
- [revisao_ordem_servico.revisao_origem_id](service-order-revision.md) → `revisao_ordem_servico.id`.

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

### 4.4. RevisionRepository

[RevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/application/RevisionRepository.java)

Porta de revisões, respostas, regras e evidências. Mantém SQL e bytes do banco fora da decisão de transição.

**Pontos de navegação na classe/contrato:** `content`, `rectify`, `create`, `get`, `lock`, `items`, `answers`, `saveAnswers`, `incrementVersion`, `addEvidence`, `evidence`, `evidenceExists`.

### 4.5. JdbcRevisionRepository

[JdbcRevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java)

Cria/copia revisões, carrega regras/respostas, grava lote e evidência e incrementa versão. content projeta perguntas/arquivos/achados; evidence recupera bytes pelo vínculo preservado.

**Pontos de navegação na classe/contrato:** `create`, `rectify`, `gen_random_uuid`, `get`, `lock`, `items`, `answers`, `saveAnswers`, `incrementVersion`, `evidenceExists`, `addEvidence`, `content`, `evidence`.

- **`lock`:** Usa a ordem pai/revisão para coordenar alterações concorrentes conforme o protocolo do módulo.
- **`saveAnswers`:** Materializa apenas o lote enviado; a transação e as guardas do caso de uso impedem aceite parcial.
- **`incrementVersion`:** Registra que o conteúdo mudou, mesmo quando a alteração foi em um filho.
- **`content`:** Lê perguntas da versão fixa, metadados de evidência e achados vinculados; não substitui download de bytes.

### 4.6. CompletionService

[CompletionService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/CompletionService.java)

Autoriza e verifica replay/pendências para selar. Chama a persistência e o contrato de abertura de NC dentro da mesma transação; confirmação exige hash e intenção válidos.

**Pontos de navegação na classe/contrato:** `seal`, `confirm`.

- **`seal`:** Verifica se o conteúdo pode ser selado ou se é replay do mesmo resultado e coordena o commit completo.
- **`confirm`:** Exige hash correspondente e intenção antes de registrar o signatário autenticado.

### 4.7. JdbcCompletionRepository

[JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java)

Materializa manifesto e hash, chama NonconformityRegistration, sela e grava outbox. matchesSeal compara autor/achados; confirm conserva a primeira confirmação por revisão/signatário.

**Pontos de navegação na classe/contrato:** `seal`, `matchesSeal`, `confirm`.

- **`seal`:** Captura snapshots, monta manifesto, registra/vincula NCs, sela e inclui evento durável no mesmo fluxo.
- **`matchesSeal`:** Compara os elementos que permitem reconhecer reenvio autorizado da selagem.
- **`confirm`:** Insere revisão/signatário/hash/intenção; conflito do par revisão/signatário conserva a primeira linha.

## 5. Regra e execução observável

Um rascunho por ordem; filhos incrementam versão; estado selado impede alteração. Retificação preserva origem/motivo e não reabre destrutivamente a revisão anterior.

**Exemplo para acompanhar no código:** Cliente com versão antiga não pode sobrescrever respostas depois de outro upload que alterou o conteúdo.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V2__create_checklists_and_revisions.sql](../../../src/main/resources/db/migration/V2__create_checklists_and_revisions.sql).
- [V4__create_completion_and_nonconformities.sql](../../../src/main/resources/db/migration/V4__create_completion_and_nonconformities.sql).
- [V6__create_immutable_reports.sql](../../../src/main/resources/db/migration/V6__create_immutable_reports.sql).
- [V7__strengthen_history_and_rectification.sql](../../../src/main/resources/db/migration/V7__strengthen_history_and_rectification.sql).
- [V8__create_service_order_schedule.sql](../../../src/main/resources/db/migration/V8__create_service_order_schedule.sql).
- [V9__preserve_treatment_and_sealing_identity.sql](../../../src/main/resources/db/migration/V9__preserve_treatment_and_sealing_identity.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcDashboardQuery.java](../../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcDashboardQuery.java) | 44, 46, 47, 73, 100, 127, 141, 157, 159 |
| [JdbcNonconformityRegistration.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcNonconformityRegistration.java) | 33, 34 |
| [JdbcTreatmentRepository.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java) | 44, 63, 178 |
| [JdbcNotificationInbox.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationInbox.java) | 41 |
| [JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | 35, 114, 120, 136 |
| [JdbcDocumentSource.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcDocumentSource.java) | 23 |
| [JdbcOrderRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderRepository.java) | 143, 157 |
| [JdbcOrderScheduling.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderScheduling.java) | 27 |
| [JdbcRevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java) | 48, 59, 69, 71, 84, 96, 104, 105, 142, 163, 178, 242, 278 |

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
