# item_checklist — Pergunta e regras de resposta

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `checklists`. **Tabela aplicada:** `item_checklist`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Contém código, descrição, instrução, ordem e regras usadas ao responder e calcular pendências. A V28 acrescenta a instrução opcional sem preencher registros anteriores.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `grupo_id` | `uuid` | Não | Grupo ao qual o item pertence; a versão é derivada por esse vínculo. |
| `codigo` | `varchar` | Não | Código legível; a abrangência de unicidade depende das regras desta tabela. |
| `descricao` | `text` | Não | Texto descritivo do conceito/fato desta linha. |
| `ordem` | `int4` | Não | Posição entre irmãos do mesmo pai. |
| `obrigatorio` | `bool` | Não | Exige resposta para permitir concluir o conteúdo conforme as pendências. |
| `permite_nao_aplicavel` | `bool` | Não | Define se NA é aceito para este item. |
| `exige_observacao_nao_conformidade` | `bool` | Não | Exige observação quando a resposta é NC. |
| `exige_evidencia_nao_conformidade` | `bool` | Não | Exige evidência aceita quando a resposta é NC. |
| `instrucao` | `text` | Sim | Orientação junto da pergunta, preservada na versão e limitada a 4000 caracteres. |

## 3. Relações e identidade

Esta tabela referencia:

- `grupo_id` → [grupo_checklist.id](checklist-group.md).

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [resposta_ordem_servico.item_id](service-order-answer.md) → `item_checklist.id`.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. ChecklistVersion

[ChecklistVersion.java](../../../src/main/java/com/asagitech/management/checklists/domain/ChecklistVersion.java)

Valida grupos, itens e códigos e constrói fingerprint do conteúdo. O comportamento de publicação justifica o modelo além de seus campos.

**Pontos de navegação na classe/contrato:** `publicationFingerprint`, `addGroup`, `publish`, `text`, `id`, `groups`.

- **`addGroup`:** Valida a adição local enquanto não publicado; não permite que a lista externa substitua regras.
- **`publish`:** Verifica grupos e itens da versão inteira, com conjuntos para IDs/códigos repetidos, antes de congelar o objeto.
- **`publicationFingerprint`:** Ordena o conteúdo segundo a estrutura da publicação e usa serialização de campos com tamanho explícito para identificar o replay.
- **`requireObservationsForNewPublication`:** Exige observação em NC nas novas publicações. O adaptador recupera reenvios idênticos antes de aplicar essa regra para preservar o contrato histórico.

### 4.2. JdbcChecklistRepository

[JdbcChecklistRepository.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistRepository.java)

Bloqueia o modelo, compara replay, numera versão, arquiva a anterior e insere grupos/itens antes de publicar. Ordem dessas instruções importa para os triggers.

**Pontos de navegação na classe/contrato:** `name`, `store`.

- **`store`:** Serializa pelo modelo, compara identidade anterior e insere versão DRAFT/filhos antes de arquivar a anterior e publicar a nova.

### 4.3. ChecklistDefinition

[ChecklistDefinition.java](../../../src/main/java/com/asagitech/management/checklists/api/ChecklistDefinition.java)

Contrato consumido por Execução para elegibilidade e regras dos itens. Não entrega o agregado de publicação para outro módulo alterar.

**Pontos de navegação na classe/contrato:** `eligible`, `items`.

### 4.4. JdbcChecklistDefinition

[JdbcChecklistDefinition.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistDefinition.java)

Consulta publicação/categoria e as regras de itens. Leitura de itens também atende versões arquivadas preservadas por revisões antigas.

**Pontos de navegação na classe/contrato:** `eligible`, `items`.

### 4.5. ChecklistCompletion

[ChecklistCompletion.java](../../../src/main/java/com/asagitech/management/serviceorders/domain/ChecklistCompletion.java)

Calcula impedimentos por item. Resposta obrigatória, NA, observação e foto não são substituídos por um percentual visual de preenchimento.

**Pontos de navegação na classe/contrato:** `pending`.

### 4.6. Revision

[Revision.java](../../../src/main/java/com/asagitech/management/serviceorders/domain/Revision.java)

Protege estado DRAFT/SEALED, versão, validação de respostas, selagem e confirmação do hash. Finding/Response são representações de seu comportamento, não tabelas JPA.

**Pontos de navegação na classe/contrato:** `requireEditable`, `validateAnswers`, `requireSealable`, `confirm`, `requireRectifiable`.

### 4.7. JdbcRevisionRepository

[JdbcRevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java)

Cria/copia revisões, carrega regras/respostas, grava lote e evidência e incrementa versão. content projeta perguntas/arquivos/achados; evidence recupera bytes pelo vínculo preservado.

**Pontos de navegação na classe/contrato:** `create`, `rectify`, `gen_random_uuid`, `get`, `lock`, `items`, `answers`, `saveAnswers`, `incrementVersion`, `evidenceExists`, `addEvidence`, `content`, `evidence`.

- **`lock`:** Usa a ordem pai/revisão para coordenar alterações concorrentes conforme o protocolo do módulo.
- **`saveAnswers`:** Materializa apenas o lote enviado; a transação e as guardas do caso de uso impedem aceite parcial.
- **`incrementVersion`:** Registra que o conteúdo mudou, mesmo quando a alteração foi em um filho.
- **`content`:** Lê perguntas da versão fixa, metadados de evidência e achados vinculados; não substitui download de bytes.

## 5. Regra e execução observável

Código não se repete na versão; grupo determina a versão. Pertencimento à revisão é validado também por SQL. Flags de observação/foto se aplicam à condição NC conforme o contrato.

**Exemplo para acompanhar no código:** Responder item de outro checklist precisa falhar, ainda que o UUID exista no banco.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V2__create_checklists_and_revisions.sql](../../../src/main/resources/db/migration/V2__create_checklists_and_revisions.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcChecklistDefinition.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistDefinition.java) | 30 |
| [JdbcChecklistQueries.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistQueries.java) | 60 |
| [JdbcChecklistRepository.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistRepository.java) | 73 |
| [JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | 64 |
| [JdbcRevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java) | 277 |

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
