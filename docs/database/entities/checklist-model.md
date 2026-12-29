# modelo_checklist — Identidade do formulário

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `checklists`. **Tabela aplicada:** `modelo_checklist`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Agrupa versões de um checklist vinculado a uma categoria. Não contém sozinho todas as perguntas publicadas.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `nome` | `varchar` | Não | Nome legível do conceito; a identidade relacional é dada pela chave, não pelo rótulo. |
| `categoria_id` | `uuid` | Não | Categoria que permite relacionar modelo físico e elegibilidade de checklist. |

## 3. Relações e identidade

Esta tabela referencia:

- `categoria_id` → [categoria_equipamento.id](equipment-category.md).

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [versao_checklist.modelo_checklist_id](checklist-version.md) → `modelo_checklist.id`.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. ChecklistController

[ChecklistController.java](../../../src/main/java/com/asagitech/management/checklists/adapters/in/http/ChecklistController.java)

Recebe publicação integral de modelo/versão/grupos/itens. A URL de catálogo é compatibilidade HTTP; a responsabilidade é de Checklists.

**Pontos de navegação na classe/contrato:** `checklist`.

- **`checklist`:** Extrai subject do principal e passa o comando integral para publish; o retorno void não promete uma árvore completa no corpo.

### 4.2. ChecklistPublication

[ChecklistPublication.java](../../../src/main/java/com/asagitech/management/checklists/application/ChecklistPublication.java)

Define os records do comando de publicação. A hierarquia enviada é conteúdo proposto; só se torna publicação após validação e commit.

### 4.3. ChecklistService

[ChecklistService.java](../../../src/main/java/com/asagitech/management/checklists/application/ChecklistService.java)

Verifica ator e estrutura, monta ChecklistVersion e coordena a gravação transacional. Não numera versões por uma leitura solta no controller.

**Pontos de navegação na classe/contrato:** `publish`.

- **`publish`:** Exige ator, valida grupos/itens nulos, monta o domínio, publica em memória e coordena store na transação.

### 4.4. ChecklistVersion

[ChecklistVersion.java](../../../src/main/java/com/asagitech/management/checklists/domain/ChecklistVersion.java)

Valida grupos, itens e códigos e constrói fingerprint do conteúdo. O comportamento de publicação justifica o modelo além de seus campos.

**Pontos de navegação na classe/contrato:** `publicationFingerprint`, `addGroup`, `publish`, `text`, `id`, `groups`.

- **`addGroup`:** Valida a adição local enquanto não publicado; não permite que a lista externa substitua regras.
- **`publish`:** Verifica grupos e itens da versão inteira, com conjuntos para IDs/códigos repetidos, antes de congelar o objeto.
- **`publicationFingerprint`:** Ordena o conteúdo segundo a estrutura da publicação e usa serialização de campos com tamanho explícito para identificar o replay.

### 4.5. ChecklistRepository

[ChecklistRepository.java](../../../src/main/java/com/asagitech/management/checklists/application/ChecklistRepository.java)

Porta de persistência da publicação. O contrato recebe conteúdo validado e identidade determinística para a gravação.

**Pontos de navegação na classe/contrato:** `store`.

### 4.6. JdbcChecklistRepository

[JdbcChecklistRepository.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistRepository.java)

Bloqueia o modelo, compara replay, numera versão, arquiva a anterior e insere grupos/itens antes de publicar. Ordem dessas instruções importa para os triggers.

**Pontos de navegação na classe/contrato:** `name`, `store`.

- **`store`:** Serializa pelo modelo, compara identidade anterior e insere versão DRAFT/filhos antes de arquivar a anterior e publicar a nova.

### 4.7. JdbcChecklistQueries

[JdbcChecklistQueries.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistQueries.java)

Monta projeções de versões elegíveis e perguntas por equipamento. Não é caminho de escrita ou reconstrução arbitrária do histórico.

**Pontos de navegação na classe/contrato:** `checklists`, `checklist`.

## 5. Regra e execução observável

Publicações sucessivas reutilizam modelId e geram novas versões; categoria/nome do modelo existente são preservados pelo contrato atual.

**Exemplo para acompanhar no código:** Uma nova versão de rotina usa o mesmo modelo, sem sobrescrever as perguntas que uma revisão antiga utilizou.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V2__create_checklists_and_revisions.sql](../../../src/main/resources/db/migration/V2__create_checklists_and_revisions.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcChecklistDefinition.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistDefinition.java) | 20 |
| [JdbcChecklistQueries.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistQueries.java) | 33 |
| [JdbcChecklistRepository.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistRepository.java) | 30, 34 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `publishesNextChecklistVersionAndReplaysIdenticalPublication`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
