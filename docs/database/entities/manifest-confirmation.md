# confirmacao_manifesto — Concordância autenticada

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `serviceorders`. **Tabela aplicada:** `confirmacao_manifesto`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Registra usuário, intenção e hash específico de uma revisão selada. Não é certificado digital ou assinatura manuscrita.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `revisao_id` | `uuid` | Não | Revisão específica do conteúdo, diferente da identidade da ordem. |
| `signatario_id` | `uuid` | Não | Usuário que confirmou o manifesto. |
| `hash_conteudo` | `bpchar` | Não | Identidade do conteúdo confirmado ou da operação deduplicada, conforme a tabela. |
| `intencao` | `text` | Não | Concordância explícita, não uma imagem de assinatura. |
| `recebida_em` | `timestamptz` | Não | Instante central do recebimento/registro. |

## 3. Relações e identidade

Esta tabela referencia:

- `revisao_id` → [revisao_ordem_servico.id](service-order-revision.md).
- `signatario_id` → [usuario.id](user.md).

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. CompletionController

[CompletionController.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/CompletionController.java)

Recebe comandos de selagem e concordância com validação do corpo. O ator é extraído de Jwt, não aceito livremente do JSON.

**Pontos de navegação na classe/contrato:** `seal`, `confirm`.

### 4.2. CompletionService

[CompletionService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/CompletionService.java)

Autoriza e verifica replay/pendências para selar. Chama a persistência e o contrato de abertura de NC dentro da mesma transação; confirmação exige hash e intenção válidos.

**Pontos de navegação na classe/contrato:** `seal`, `confirm`.

- **`seal`:** Verifica se o conteúdo pode ser selado ou se é replay do mesmo resultado e coordena o commit completo.
- **`confirm`:** Exige hash correspondente e intenção antes de registrar o signatário autenticado.

### 4.3. Revision

[Revision.java](../../../src/main/java/com/asagitech/management/serviceorders/domain/Revision.java)

Protege estado DRAFT/SEALED, versão, validação de respostas, selagem e confirmação do hash. Finding/Response são representações de seu comportamento, não tabelas JPA.

**Pontos de navegação na classe/contrato:** `requireEditable`, `validateAnswers`, `requireSealable`, `confirm`, `requireRectifiable`.

### 4.4. CompletionRepository

[CompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/application/CompletionRepository.java)

Contrato de selagem, comparação de replay e confirmação. A implementação cuida da materialização persistente, sem expor SQL ao caso de uso.

**Pontos de navegação na classe/contrato:** `seal`, `matchesSeal`, `confirm`.

### 4.5. JdbcCompletionRepository

[JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java)

Materializa manifesto e hash, chama NonconformityRegistration, sela e grava outbox. matchesSeal compara autor/achados; confirm conserva a primeira confirmação por revisão/signatário.

**Pontos de navegação na classe/contrato:** `seal`, `matchesSeal`, `confirm`.

- **`seal`:** Captura snapshots, monta manifesto, registra/vincula NCs, sela e inclui evento durável no mesmo fluxo.
- **`matchesSeal`:** Compara os elementos que permitem reconhecer reenvio autorizado da selagem.
- **`confirm`:** Insere revisão/signatário/hash/intenção; conflito do par revisão/signatário conserva a primeira linha.

### 4.6. JdbcDocumentSource

[JdbcDocumentSource.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcDocumentSource.java)

Consulta manifesto preservado, frente histórica e existência de confirmação. Não gera PDF nem altera Execução.

**Pontos de navegação na classe/contrato:** `source`.

## 5. Regra e execução observável

Unicidade revisão/signatário; trigger confere hash selado e impede update/delete. Reenvio atual conserva a primeira linha com ON CONFLICT DO NOTHING.

**Exemplo para acompanhar no código:** Hash errado é recusado. Outra intenção reenviada não substitui a primeira, mas também não recebe comparação forte no contrato atual.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V4__create_completion_and_nonconformities.sql](../../../src/main/resources/db/migration/V4__create_completion_and_nonconformities.sql).
- [V6__create_immutable_reports.sql](../../../src/main/resources/db/migration/V6__create_immutable_reports.sql).
- [V7__strengthen_history_and_rectification.sql](../../../src/main/resources/db/migration/V7__strengthen_history_and_rectification.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | 166 |
| [JdbcDocumentSource.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcDocumentSource.java) | 22 |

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
