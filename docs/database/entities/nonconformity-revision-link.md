# nao_conformidade_revisao — Vínculo histórico

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `nonconformities`. **Tabela aplicada:** `nao_conformidade_revisao`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Relaciona uma NC preservada à resposta em uma revisão. Separa a origem da NC das revisões que a referenciam.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `nao_conformidade_id` | `uuid` | Não | NC estável associada ao ciclo/vínculo/histórico. |
| `resposta_id` | `uuid` | Não | Resposta exata à qual o vínculo/arquivo pertence. |

## 3. Relações e identidade

Esta tabela referencia:

- `nao_conformidade_id` → [nao_conformidade.id](nonconformity.md).
- `resposta_id` → [resposta_ordem_servico.id](service-order-answer.md).

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. NonconformityRegistration

[NonconformityRegistration.java](../../../src/main/java/com/asagitech/management/nonconformities/api/NonconformityRegistration.java)

Contrato público usado na selagem para abrir/vincular a NC. Sua execução participa da transação local do chamador.

**Pontos de navegação na classe/contrato:** `register`.

### 4.2. JdbcNonconformityRegistration

[JdbcNonconformityRegistration.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcNonconformityRegistration.java)

register verifica se o achado já existe. Se existir, exige mesma ordem/item/classificação em retificação; se não, abre NC/histórico. Por fim insere o vínculo à resposta da revisão.

**Pontos de navegação na classe/contrato:** `register`, `exists`.

### 4.3. CompletionService

[CompletionService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/CompletionService.java)

Autoriza e verifica replay/pendências para selar. Chama a persistência e o contrato de abertura de NC dentro da mesma transação; confirmação exige hash e intenção válidos.

**Pontos de navegação na classe/contrato:** `seal`, `confirm`.

- **`seal`:** Verifica se o conteúdo pode ser selado ou se é replay do mesmo resultado e coordena o commit completo.
- **`confirm`:** Exige hash correspondente e intenção antes de registrar o signatário autenticado.

### 4.4. JdbcCompletionRepository

[JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java)

Materializa manifesto e hash, chama NonconformityRegistration, sela e grava outbox. matchesSeal compara autor/achados; confirm conserva a primeira confirmação por revisão/signatário.

**Pontos de navegação na classe/contrato:** `seal`, `matchesSeal`, `confirm`.

- **`seal`:** Captura snapshots, monta manifesto, registra/vincula NCs, sela e inclui evento durável no mesmo fluxo.
- **`matchesSeal`:** Compara os elementos que permitem reconhecer reenvio autorizado da selagem.
- **`confirm`:** Insere revisão/signatário/hash/intenção; conflito do par revisão/signatário conserva a primeira linha.

### 4.5. JdbcRevisionRepository

[JdbcRevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java)

Cria/copia revisões, carrega regras/respostas, grava lote e evidência e incrementa versão. content projeta perguntas/arquivos/achados; evidence recupera bytes pelo vínculo preservado.

**Pontos de navegação na classe/contrato:** `create`, `rectify`, `gen_random_uuid`, `get`, `lock`, `items`, `answers`, `saveAnswers`, `incrementVersion`, `evidenceExists`, `addEvidence`, `content`, `evidence`.

- **`lock`:** Usa a ordem pai/revisão para coordenar alterações concorrentes conforme o protocolo do módulo.
- **`saveAnswers`:** Materializa apenas o lote enviado; a transação e as guardas do caso de uso impedem aceite parcial.
- **`incrementVersion`:** Registra que o conteúdo mudou, mesmo quando a alteração foi em um filho.
- **`content`:** Lê perguntas da versão fixa, metadados de evidência e achados vinculados; não substitui download de bytes.

## 5. Regra e execução observável

Chave composta e trigger de imutabilidade. Vínculo é criado pelo proprietário da NC na transação de selagem, não pelo frontend escrevendo IDs arbitrários.

**Exemplo para acompanhar no código:** Uma retificação pode vincular a mesma NC à nova resposta sem contabilizar uma segunda NC.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V7__strengthen_history_and_rectification.sql](../../../src/main/resources/db/migration/V7__strengthen_history_and_rectification.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcNonconformityRegistration.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcNonconformityRegistration.java) | 73 |
| [JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | 144 |
| [JdbcRevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java) | 296 |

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
