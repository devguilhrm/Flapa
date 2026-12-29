# nao_conformidade — Agregado de tratamento

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `nonconformities`. **Tabela aplicada:** `nao_conformidade`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Problema aberto na selagem e tratado por responsável, prazo, intervenções e verificação.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `resposta_origem_id` | `uuid` | Não | Resposta que originou a NC. Revisões posteriores podem se vincular sem trocar essa origem. |
| `componente_id` | `uuid` | Não | Componente classificado no achado. |
| `tipo_defeito_id` | `uuid` | Não | Tipo de defeito classificado no achado. |
| `descricao` | `text` | Não | Texto descritivo do conceito/fato desta linha. |
| `criticidade` | `varchar` | Não | LOW, MEDIUM, HIGH ou CRITICAL. |
| `situacao` | `varchar` | Não | Estado persistido; ler as transições do caso de uso, não atribuir uma string arbitrária. |
| `responsavel_id` | `uuid` | Sim | Usuário responsável atribuído; não é automaticamente o verificador. |
| `prazo_conclusao_em` | `timestamptz` | Sim | Prazo acordado, usado para atraso; null é ausência de prazo, não prazo cumprido. |
| `aberta_em` | `timestamptz` | Não | Instante de abertura, usado também em filtros e coortes. |
| `concluida_em` | `timestamptz` | Sim | Instante de conclusão; sua semântica depende de ser NC ou ação corretiva. |
| `versao` | `int8` | Não | Controle de concorrência do estado. Não confundir com número de revisão ou de publicação. |

## 3. Relações e identidade

Esta tabela referencia:

- `componente_id` → [componente.id](component.md).
- `resposta_origem_id` → [resposta_ordem_servico.id](service-order-answer.md).
- `tipo_defeito_id` → [tipo_defeito.id](defect-type.md).
- `responsavel_id` → [usuario.id](user.md).

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [ciclo_tratamento.nao_conformidade_id](treatment-cycle.md) → `nao_conformidade.id`.
- [historico_nao_conformidade.nao_conformidade_id](nonconformity-history.md) → `nao_conformidade.id`.
- [nao_conformidade_revisao.nao_conformidade_id](nonconformity-revision-link.md) → `nao_conformidade.id`.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. TreatmentController

[TreatmentController.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/TreatmentController.java)

Expõe lista/detalhe e comandos assign/submit/review. Versão esperada e cycleId são partes diferentes do comando de decisão.

**Pontos de navegação na classe/contrato:** `list`, `get`, `assign`, `submit`, `review`.

### 4.2. TreatmentCommands

[TreatmentCommands.java](../../../src/main/java/com/asagitech/management/nonconformities/api/TreatmentCommands.java)

Contrato de consulta/tratamento exposto pelo módulo. A presença de get/list nessa interface não cria outro caminho de escrita fora do proprietário.

**Pontos de navegação na classe/contrato:** `list`, `get`, `assign`, `submit`, `review`.

### 4.3. TreatmentService

[TreatmentService.java](../../../src/main/java/com/asagitech/management/nonconformities/application/TreatmentService.java)

Autoriza frente histórica, bloqueia NC, exige versão e usa as transições do domínio. submit cria ciclo; review valida ciclo e ator antes de persistir decisão/histórico.

**Pontos de navegação na classe/contrato:** `list`, `get`, `lock`, `assign`, `submit`, `review`.

- **`list`:** Exige frente histórica, valida paginação/status e delega os filtros antes da paginação SQL.
- **`assign`:** Bloqueia a NC, exige versão e responsável autorizado, grava atribuição e trilha.
- **`submit`:** Confere executor e transição, cria ciclo/ação e devolve a identidade da tentativa.
- **`review`:** Exige versão, ciclo e verificador independente; persiste decisão, encerra ciclo e registra efeito.

### 4.4. Nonconformity

[Nonconformity.java](../../../src/main/java/com/asagitech/management/nonconformities/domain/Nonconformity.java)

Modelo de estado da NC com regras de atribuição, submissão e verificação. O fato de existir uma linha não permite pular transições.

**Pontos de navegação na classe/contrato:** `requireVersion`, `assign`, `submit`, `review`.

### 4.5. TreatmentState

[TreatmentState.java](../../../src/main/java/com/asagitech/management/nonconformities/domain/TreatmentState.java)

Enum e transições permitidas. Reprovação leva a IN_PROGRESS; simples atribuição de uma String não substitui essas guardas.

**Pontos de navegação na classe/contrato:** `assign`, `submit`, `review`.

### 4.6. JdbcNonconformityRegistration

[JdbcNonconformityRegistration.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcNonconformityRegistration.java)

register verifica se o achado já existe. Se existir, exige mesma ordem/item/classificação em retificação; se não, abre NC/histórico. Por fim insere o vínculo à resposta da revisão.

**Pontos de navegação na classe/contrato:** `register`, `exists`.

### 4.7. JdbcTreatmentRepository

[JdbcTreatmentRepository.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java)

Consulta frente por origem da NC e cycleId aberto. submit insere ciclo/ação e atualiza NC; review insere decisão e encerra ciclo; recordHistory registra trilha e outbox.

**Pontos de navegação na classe/contrato:** `load`, `get`, `list`, `missing`, `lock`, `assign`, `submit`, `cycle`, `review`, `recordHistory`.

- **`get`:** Deriva a frente pela origem e inclui subconsulta do ciclo aberto; não reconstrói todo o histórico de intervenções.
- **`submit`:** Numera/insere ciclo, registra a ação e atualiza o estado/versionamento da NC.
- **`review`:** Insere decisão única do ciclo, encerra tentativa e define conclusão conforme o resultado.
- **`recordHistory`:** Acrescenta trilha imutável e evento durável do tratamento.

## 5. Regra e execução observável

UUID do achado identifica a NC; retificação só reutiliza origem/classificação compatível. Decisão exige ciclo corrente e verificador diferente do executor.

**Exemplo para acompanhar no código:** Após reprovação, IN_PROGRESS admite nova submissão; aprovar o ciclo antigo deve falhar mesmo com versão atual.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V4__create_completion_and_nonconformities.sql](../../../src/main/resources/db/migration/V4__create_completion_and_nonconformities.sql).
- [V7__strengthen_history_and_rectification.sql](../../../src/main/resources/db/migration/V7__strengthen_history_and_rectification.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcDashboardQuery.java](../../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcDashboardQuery.java) | 72, 99, 126, 158 |
| [JdbcNonconformityRegistration.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcNonconformityRegistration.java) | 23, 31, 56 |
| [JdbcTreatmentRepository.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java) | 43, 62, 88, 98, 123, 163, 176 |
| [JdbcNotificationInbox.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationInbox.java) | 40 |
| [JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | 144 |
| [JdbcOrderRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderRepository.java) | 156 |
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
