# validacao_correcao — Decisão independente

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `nonconformities`. **Tabela aplicada:** `validacao_correcao`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Guarda aprovação/reprovação do ciclo, observação, verificador e instante.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `ciclo_tratamento_id` | `uuid` | Não | Tentativa específica à qual ação/decisão pertence. |
| `validador_id` | `uuid` | Não | Usuário que verifica a intervenção; deve ser independente do executor. |
| `resultado` | `varchar` | Não | Resultado persistido; no sync é string JSON, na decisão é APPROVED/REJECTED. |
| `observacao` | `text` | Não | Texto da resposta/decisão/histórico; a regra de obrigatoriedade depende desse contexto. |
| `validada_em` | `timestamptz` | Não | Instante central da verificação. |

## 3. Relações e identidade

Esta tabela referencia:

- `ciclo_tratamento_id` → [ciclo_tratamento.id](treatment-cycle.md).
- `validador_id` → [usuario.id](user.md).

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. TreatmentController

[TreatmentController.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/TreatmentController.java)

Expõe lista/detalhe e comandos assign/submit/review. Versão esperada e cycleId são partes diferentes do comando de decisão.

**Pontos de navegação na classe/contrato:** `list`, `get`, `assign`, `submit`, `review`.

### 4.2. TreatmentService

[TreatmentService.java](../../../src/main/java/com/asagitech/management/nonconformities/application/TreatmentService.java)

Autoriza frente histórica, bloqueia NC, exige versão e usa as transições do domínio. submit cria ciclo; review valida ciclo e ator antes de persistir decisão/histórico.

**Pontos de navegação na classe/contrato:** `list`, `get`, `lock`, `assign`, `submit`, `review`.

- **`list`:** Exige frente histórica, valida paginação/status e delega os filtros antes da paginação SQL.
- **`assign`:** Bloqueia a NC, exige versão e responsável autorizado, grava atribuição e trilha.
- **`submit`:** Confere executor e transição, cria ciclo/ação e devolve a identidade da tentativa.
- **`review`:** Exige versão, ciclo e verificador independente; persiste decisão, encerra ciclo e registra efeito.

### 4.3. Nonconformity

[Nonconformity.java](../../../src/main/java/com/asagitech/management/nonconformities/domain/Nonconformity.java)

Modelo de estado da NC com regras de atribuição, submissão e verificação. O fato de existir uma linha não permite pular transições.

**Pontos de navegação na classe/contrato:** `requireVersion`, `assign`, `submit`, `review`.

### 4.4. TreatmentCycle

[TreatmentCycle.java](../../../src/main/java/com/asagitech/management/nonconformities/domain/TreatmentCycle.java)

Projeção de ciclo com origem, submissão/encerramento e executores, usada para validar a decisão corrente e a independência do verificador.

**Pontos de navegação na classe/contrato:** `requireReviewable`.

### 4.5. JdbcTreatmentRepository

[JdbcTreatmentRepository.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java)

Consulta frente por origem da NC e cycleId aberto. submit insere ciclo/ação e atualiza NC; review insere decisão e encerra ciclo; recordHistory registra trilha e outbox.

**Pontos de navegação na classe/contrato:** `load`, `get`, `list`, `missing`, `lock`, `assign`, `submit`, `cycle`, `review`, `recordHistory`.

- **`get`:** Deriva a frente pela origem e inclui subconsulta do ciclo aberto; não reconstrói todo o histórico de intervenções.
- **`submit`:** Numera/insere ciclo, registra a ação e atualiza o estado/versionamento da NC.
- **`review`:** Insere decisão única do ciclo, encerra tentativa e define conclusão conforme o resultado.
- **`recordHistory`:** Acrescenta trilha imutável e evento durável do tratamento.

## 5. Regra e execução observável

Uma decisão por ciclo, imutabilidade e proteção SQL contra verificador executor. Versão/ciclo corrente também são verificados na aplicação.

**Exemplo para acompanhar no código:** Mesmo responsável que realizou a ação não pode aprová-la usando outro endpoint; a regra não depende apenas do botão da tela.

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
| [JdbcTreatmentRepository.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java) | 158 |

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
