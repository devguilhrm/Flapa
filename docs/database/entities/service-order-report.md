# relatorio_ordem_servico — Documento preservado

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `documents`. **Tabela aplicada:** `relatorio_ordem_servico`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Armazena PDF específico da revisão/template com bytes e SHA-256 próprios.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `revisao_id` | `uuid` | Não | Revisão específica do conteúdo, diferente da identidade da ordem. |
| `versao_template` | `varchar` | Não | Identifica o formato de renderização do relatório. |
| `sha256` | `bpchar` | Não | Digest SHA-256 do conteúdo definido pelo fluxo desta tabela; não prova identidade certificada. |
| `conteudo` | `bytea` | Não | Bytes do PDF persistido; não é HTML ou o manifesto textual. |
| `gerado_em` | `timestamptz` | Não | Instante de geração/persistência do PDF. |

## 3. Relações e identidade

Esta tabela referencia:

- `revisao_id` → [revisao_ordem_servico.id](service-order-revision.md).

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. ReportController

[ReportController.java](../../../src/main/java/com/asagitech/management/documents/adapters/in/http/ReportController.java)

Expõe geração do relatório e download binário. Retorna identidade/hash; baixar exige nova autorização.

**Pontos de navegação na classe/contrato:** `generate`, `file`.

### 4.2. ReportService

[ReportService.java](../../../src/main/java/com/asagitech/management/documents/application/ReportService.java)

Confere frente e confirmação, recupera relatório existente ou renderiza/calcula hash e persiste. download não assume que possuir o ID autoriza o arquivo.

**Pontos de navegação na classe/contrato:** `generate`, `download`.

- **`generate`:** Exige fonte confirmada, procura revisão/template já emitida e, se necessário, renderiza e calcula hash dos bytes.
- **`download`:** Recupera o PDF preservado e reautoriza pela frente da fonte, sem confiar na posse do ID.

### 4.3. ReportRepository

[ReportRepository.java](../../../src/main/java/com/asagitech/management/documents/application/ReportRepository.java)

Porta para fonte e arquivo persistido. Report contém a identidade da revisão/template e os bytes preservados.

**Pontos de navegação na classe/contrato:** `source`, `findForRevision`, `find`, `save`.

### 4.4. JdbcReportRepository

[JdbcReportRepository.java](../../../src/main/java/com/asagitech/management/documents/adapters/out/persistence/JdbcReportRepository.java)

Busca a fonte por contrato de Execução e persiste/recupera PDF. A unicidade da revisão/template resolve a identidade do documento gerado.

**Pontos de navegação na classe/contrato:** `source`, `findForRevision`, `find`, `save`, `map`.

### 4.5. DocumentSource

[DocumentSource.java](../../../src/main/java/com/asagitech/management/serviceorders/api/DocumentSource.java)

Contrato público de Execução para Documentos: manifesto, frente e presença de confirmação. Não exporta a revisão mutável.

**Pontos de navegação na classe/contrato:** `source`.

### 4.6. JdbcDocumentSource

[JdbcDocumentSource.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcDocumentSource.java)

Consulta manifesto preservado, frente histórica e existência de confirmação. Não gera PDF nem altera Execução.

**Pontos de navegação na classe/contrato:** `source`.

### 4.7. PdfReportRenderer

[PdfReportRenderer.java](../../../src/main/java/com/asagitech/management/documents/adapters/out/pdf/PdfReportRenderer.java)

Implementação PDFBox que lê a fonte preservada e produz bytes. Não busca cadastros atuais para reescrever o manifesto histórico.

**Pontos de navegação na classe/contrato:** `render`, `wrap`.

## 5. Regra e execução observável

Geração exige confirmação; unicidade revisão/template e preservação de bytes impedem reemissão destrutiva. Download revalida frente histórica.

**Exemplo para acompanhar no código:** Retificar uma revisão não sobrescreve o PDF anterior nem recalcula seu conteúdo a partir de cadastros atuais.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V6__create_immutable_reports.sql](../../../src/main/resources/db/migration/V6__create_immutable_reports.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcReportRepository.java](../../../src/main/java/com/asagitech/management/documents/adapters/out/persistence/JdbcReportRepository.java) | 31, 39, 54 |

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
