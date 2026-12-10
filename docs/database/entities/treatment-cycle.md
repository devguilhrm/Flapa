# ciclo_tratamento — Tentativa de correção

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `nonconformities`. **Tabela aplicada:** `ciclo_tratamento`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Identidade e número da tentativa, com início, submissão e encerramento. É diferente de status global da NC.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `nao_conformidade_id` | `uuid` | Não | NC estável associada ao ciclo/vínculo/histórico. |
| `numero` | `int4` | Não | Ordinal dentro do pai; não substitui a identidade UUID. |
| `iniciado_em` | `timestamptz` | Não | Início da tentativa informado no fluxo de submissão. |
| `submetido_em` | `timestamptz` | Sim | Instante de submissão da tentativa. |
| `encerrado_em` | `timestamptz` | Sim | Fim do ciclo após decisão; null identifica ciclo aberto. |

## 3. Relações e identidade

Esta tabela referencia:

- `nao_conformidade_id` → [nao_conformidade.id](nonconformity.md).

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [acao_corretiva.ciclo_tratamento_id](corrective-action.md) → `ciclo_tratamento.id`.
- [validacao_correcao.ciclo_tratamento_id](correction-review.md) → `ciclo_tratamento.id`.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. TreatmentService

[TreatmentService.java](../../../src/main/java/com/asagitech/management/nonconformities/application/TreatmentService.java)

Autoriza frente histórica, bloqueia NC, exige versão e usa as transições do domínio. submit cria ciclo; review valida ciclo e ator antes de persistir decisão/histórico.

**Pontos de navegação na classe/contrato:** `list`, `get`, `lock`, `assign`, `submit`, `review`.

- **`list`:** Exige frente histórica, valida paginação/status e delega os filtros antes da paginação SQL.
- **`assign`:** Bloqueia a NC, exige versão e responsável autorizado, grava atribuição e trilha.
- **`submit`:** Confere executor e transição, cria ciclo/ação e devolve a identidade da tentativa.
- **`review`:** Exige versão, ciclo e verificador independente; persiste decisão, encerra ciclo e registra efeito.

### 4.2. Nonconformity

[Nonconformity.java](../../../src/main/java/com/asagitech/management/nonconformities/domain/Nonconformity.java)

Modelo de estado da NC com regras de atribuição, submissão e verificação. O fato de existir uma linha não permite pular transições.

**Pontos de navegação na classe/contrato:** `requireVersion`, `assign`, `submit`, `review`.

### 4.3. TreatmentCycle

[TreatmentCycle.java](../../../src/main/java/com/asagitech/management/nonconformities/domain/TreatmentCycle.java)

Projeção de ciclo com origem, submissão/encerramento e executores, usada para validar a decisão corrente e a independência do verificador.

**Pontos de navegação na classe/contrato:** `requireReviewable`.

### 4.4. TreatmentRepository

[TreatmentRepository.java](../../../src/main/java/com/asagitech/management/nonconformities/application/TreatmentRepository.java)

Porta de tratamento e suas projeções. Contrata load/lock, alterações e trilha sem colocar JDBC no núcleo.

**Pontos de navegação na classe/contrato:** `load`, `list`, `get`, `lock`, `assign`, `submit`, `cycle`, `review`, `recordHistory`.

### 4.5. JdbcTreatmentRepository

[JdbcTreatmentRepository.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java)

Consulta frente por origem da NC e cycleId aberto. submit insere ciclo/ação e atualiza NC; review insere decisão e encerra ciclo; recordHistory registra trilha e outbox.

**Pontos de navegação na classe/contrato:** `load`, `get`, `list`, `missing`, `lock`, `assign`, `submit`, `cycle`, `review`, `recordHistory`.

- **`get`:** Deriva a frente pela origem e inclui subconsulta do ciclo aberto; não reconstrói todo o histórico de intervenções.
- **`submit`:** Numera/insere ciclo, registra a ação e atualiza o estado/versionamento da NC.
- **`review`:** Insere decisão única do ciclo, encerra tentativa e define conclusão conforme o resultado.
- **`recordHistory`:** Acrescenta trilha imutável e evento durável do tratamento.

### 4.6. TreatmentController

[TreatmentController.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/TreatmentController.java)

Expõe lista/detalhe e comandos assign/submit/review. Versão esperada e cycleId são partes diferentes do comando de decisão.

**Pontos de navegação na classe/contrato:** `list`, `get`, `assign`, `submit`, `review`.

## 5. Regra e execução observável

Número único por NC e índice parcial para ciclo aberto. Submissão cria tentativa; decisão a encerra. Consulta de NC expõe cycleId aberto para outra sessão.

**Exemplo para acompanhar no código:** Reprovar não apaga tentativa; próxima submissão cria outro ID e mantém o ciclo anterior consultável pelo banco.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V4__create_completion_and_nonconformities.sql](../../../src/main/resources/db/migration/V4__create_completion_and_nonconformities.sql).
- [V9__preserve_treatment_and_sealing_identity.sql](../../../src/main/resources/db/migration/V9__preserve_treatment_and_sealing_identity.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcDashboardQuery.java](../../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcDashboardQuery.java) | 82 |
| [JdbcTreatmentRepository.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java) | 43, 61, 109, 110, 137, 161 |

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
