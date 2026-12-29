# componente — Referência da classificação

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `nonconformities`. **Tabela aplicada:** `componente`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Identifica a parte envolvida na anomalia. Não é a causa declarada do Pareto mensal do radar.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `nome` | `varchar` | Não | Nome legível do conceito; a identidade relacional é dada pela chave, não pelo rótulo. |

## 3. Relações e identidade

Não há FK de saída declarada no modelo aplicado para esta tabela. Isso não dispensa a validação de contexto do caso de uso.

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [nao_conformidade.componente_id](nonconformity.md) → `componente.id`.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. ClassificationController

[ClassificationController.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/ClassificationController.java)

Expõe cadastro de componente e tipo de defeito. Usa o sujeito autenticado e o proprietário Tratamento, apesar da URL catalog.

**Pontos de navegação na classe/contrato:** `component`, `defect`.

### 4.2. ClassificationCatalog

[ClassificationCatalog.java](../../../src/main/java/com/asagitech/management/nonconformities/application/ClassificationCatalog.java)

Porta administrativa das classificações. Não é contrato universal de cadastro de todos os módulos.

**Pontos de navegação na classe/contrato:** `createComponent`, `createDefectType`.

### 4.3. JdbcClassificationCatalog

[JdbcClassificationCatalog.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcClassificationCatalog.java)

Exige ator ativo e insere componente/tipo. A operação não abre NC; isso ocorre durante selagem.

**Pontos de navegação na classe/contrato:** `name`, `createComponent`, `createDefectType`.

### 4.4. ClassificationQueryController

[ClassificationQueryController.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/ClassificationQueryController.java)

Expõe os dois catálogos de classificação, com respostas tipadas. A seleção kind é limitada pelas rotas suportadas.

**Pontos de navegação na classe/contrato:** `classifications`.

### 4.5. JdbcClassificationQueries

[JdbcClassificationQueries.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcClassificationQueries.java)

Lista classificações após validar o ator. Não devolve o estado de tratamento das NCs.

**Pontos de navegação na classe/contrato:** `classifications`.

### 4.6. JdbcNonconformityRegistration

[JdbcNonconformityRegistration.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcNonconformityRegistration.java)

register verifica se o achado já existe. Se existir, exige mesma ordem/item/classificação em retificação; se não, abre NC/histórico. Por fim insere o vínculo à resposta da revisão.

**Pontos de navegação na classe/contrato:** `register`, `exists`.

## 5. Regra e execução observável

Nome único no cadastro inicial; NC referencia seu ID. Escrita exige escopo de catálogo e usuário local ativo.

**Exemplo para acompanhar no código:** O componente Freio pode aparecer em diversas NCs, sem duplicar o cadastro a cada ocorrência.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V4__create_completion_and_nonconformities.sql](../../../src/main/resources/db/migration/V4__create_completion_and_nonconformities.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [ClassificationController.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/ClassificationController.java) | 26 |
| [JdbcClassificationCatalog.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcClassificationCatalog.java) | 25 |
| [JdbcClassificationQueries.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcClassificationQueries.java) | 25 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `inactiveUserCannotWriteClassificationCatalog`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
