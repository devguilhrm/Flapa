# evidencia_resposta — Arquivo de execução

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `serviceorders`. **Tabela aplicada:** `evidencia_resposta`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Persiste bytes, MIME, nome, hash e vínculo a uma resposta; nunca é apenas um caminho fornecido pelo cliente.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `resposta_id` | `uuid` | Não | Resposta exata à qual o vínculo/arquivo pertence. |
| `nome_original` | `varchar` | Não | Nome informado para o arquivo; não é caminho de armazenamento autorizado. |
| `tipo_conteudo` | `varchar` | Não | MIME aceito após verificação, não apenas uma extensão do nome. |
| `sha256` | `bpchar` | Não | Digest SHA-256 do conteúdo definido pelo fluxo desta tabela; não prova identidade certificada. |
| `conteudo` | `bytea` | Não | Bytes da imagem aceita e preservada na mesma transação. |
| `criada_em` | `timestamptz` | Não | Instante central de criação. |

## 3. Relações e identidade

Esta tabela referencia:

- `resposta_id` → [resposta_ordem_servico.id](service-order-answer.md).

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. EvidenceController

[EvidenceController.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/EvidenceController.java)

Recebe multipart e devolve download binário autorizado. Encaminha ID, versão e arquivo; não aceita simplesmente um caminho remoto como evidência.

**Pontos de navegação na classe/contrato:** `upload`, `download`.

### 4.2. EvidenceService

[EvidenceService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/EvidenceService.java)

Valida tipo, imagem, bytes e replay e coordena o vínculo à revisão. Reutiliza o fluxo autorizado de revisão para upload/download.

**Pontos de navegação na classe/contrato:** `upload`, `download`, `verifyImage`, `invalidImage`.

### 4.3. Evidence

[Evidence.java](../../../src/main/java/com/asagitech/management/serviceorders/domain/Evidence.java)

Representa regras do arquivo aceito e seu conteúdo verificável. Procure limites e verificação de imagem para distinguir confiança no MIME de validação real.

**Pontos de navegação na classe/contrato:** `content`, `hash`.

### 4.4. EvidenceFile

[EvidenceFile.java](../../../src/main/java/com/asagitech/management/serviceorders/application/EvidenceFile.java)

Projeção usada no transporte interno de bytes e metadados. Não representa uma entidade JPA ou uma URL pública.

**Pontos de navegação na classe/contrato:** `content`.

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

### 4.7. RevisionService

[RevisionService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/RevisionService.java)

Coordena versão fixa de checklist, autorização via ordem, retificação, lote, conteúdo e pendências. É o fluxo compartilhado com comandos offline.

**Pontos de navegação na classe/contrato:** `create`, `rectify`, `get`, `save`, `content`, `pending`.

- **`create`:** Relaciona ordem e versão elegível, respeitando a identidade da primeira revisão.
- **`rectify`:** Autoriza origem e cria novo rascunho preservando revisão anterior e motivo.
- **`save`:** Valida lote/versão e coordena respostas e incremento de conteúdo como uma operação.
- **`pending`:** Compara regras do formulário, respostas e evidências aceitas para produzir motivos impeditivos.

## 5. Regra e execução observável

Caso de uso verifica PNG/JPEG, tamanho e pixels. Reenvio exige bytes/alvo compatíveis; download reautoriza. Banco protege evidência e conteúdo selado.

**Exemplo para acompanhar no código:** Usar o ID de uma foto em outro item conflita; saber o UUID não autoriza baixar foto de outra frente.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V2__create_checklists_and_revisions.sql](../../../src/main/resources/db/migration/V2__create_checklists_and_revisions.sql).
- [V4__create_completion_and_nonconformities.sql](../../../src/main/resources/db/migration/V4__create_completion_and_nonconformities.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | 76 |
| [JdbcRevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java) | 118, 120, 203, 247, 266, 287, 308 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `requiresAnotherVerifierAndPreservesRejectedCycles`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).


## Retirada em rascunho (V21)

`evidencia_removida` pertence a Execução e referencia a evidência original sem apagar seus bytes, nome ou hash. Registra `evidencia_id` (PK/FK), `ator_id` (FK), `versao_base` positiva, `motivo` obrigatório de até 4000 caracteres e `removida_em` central. Não há backfill: evidências anteriores permanecem ativas até comando explícito.

`EvidenceService.remove` revalida acesso e alvo, exige revisão DRAFT e versão corrente. O trigger adquire locks ordem → revisão, incrementa a versão e grava auditoria na mesma transação. A retirada não aceita UPDATE/DELETE. Conteúdo ativo, pendências, cópia de retificação e manifesto ignoram a foto retirada; `removedEvidence` conserva sua trilha e download retorna 404.

O POST `service-orders/revisions/{revisionId}/evidence/{id}/remove` recebe `{expectedVersion,reason}`. Reenvio pelo mesmo ator/base/motivo retorna o recibo original `{revisionId,version}` mesmo depois de novas edições ou selagem; corpo diferente conflita. O UUID retirado não pode ser reutilizado no upload. Substituição exige outra evidência com novo UUID. `SchedulingIntegrationIT.removesDraftEvidenceWithVersionAndKeepsBytesAndSealedHistory` comprova API, concorrência, bytes preservados, manifesto e escrita SQL direta no PostgreSQL.
