# agendamento_ordem_servico — Reserva por identidade

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `scheduling`. **Tabela aplicada:** `agendamento_ordem_servico`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Intervalo e responsável de atendimento de um equipamento, com UUID próprio e eventual vínculo à ordem.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `equipamento_id` | `uuid` | Não | Identidade do equipamento envolvido; não copiar sua árvore inteira para usar essa FK. |
| `frente_trabalho_id` | `uuid` | Não | Frente de contexto. Em fatos históricos/snapshots não deve ser substituída pela lotação atual. |
| `responsavel_id` | `uuid` | Não | Usuário responsável atribuído; não é automaticamente o verificador. |
| `inicio_previsto` | `timestamptz` | Não | Início previsto da reserva. |
| `fim_previsto` | `timestamptz` | Não | Fim previsto, exclusivo para sobreposição. |
| `situacao` | `varchar` | Não | RESERVED, FULFILLED ou CANCELLED. |
| `ordem_servico_id` | `uuid` | Sim | Ordem estável relacionada ao registro. |
| `motivo_cancelamento` | `text` | Sim | Justificativa de cancelamento; não apaga o registro. |
| `versao` | `int8` | Não | Controle de concorrência do estado. Não confundir com número de revisão ou de publicação. |
| `versao_checklist_id` | `uuid` | Sim | Versão escolhida para execução; null preserva reserva legada ainda sem seleção. |
| `operador` | `varchar(160)` | Não | Nome declarado na programação. |
| `nao_conformidade_id` | `uuid` | Sim | Origem de ocorrência no mesmo equipamento. |
| `relatorio_id` | `uuid` | Sim | PDF preservado que fundamentou o atendimento; null nos atendimentos legados, sem backfill fictício. |

## 3. Relações e identidade

Esta tabela referencia:

- `equipamento_id` → [equipamento.id](equipment.md).
- `frente_trabalho_id` → [frente_trabalho.id](work-front.md).
- `ordem_servico_id` → [ordem_servico.id](service-order.md).
- `responsavel_id` → [usuario.id](user.md).
- `versao_checklist_id` → [versao_checklist.id](checklist-version.md).
- `nao_conformidade_id` → [nao_conformidade.id](nonconformity.md).
- `relatorio_id` → [relatorio_ordem_servico.id](service-order-report.md).

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. ScheduleController

[ScheduleController.java](../../../src/main/java/com/asagitech/management/scheduling/adapters/in/http/ScheduleController.java)

Recebe reserva/cancelamento/atendimento e lista por intervalo. Programação é identificada por ID, não pela data apenas.

**Pontos de navegação na classe/contrato:** `reserve`, `fulfill`, `cancel`, `list`.

### 4.2. ScheduleService

[ScheduleService.java](../../../src/main/java/com/asagitech/management/scheduling/application/ScheduleService.java)

Autoriza equipamento/frente e responsável e coordena versão e transações. Atendimento valida ordem executada pelo contrato de Execução.

**Pontos de navegação na classe/contrato:** `reserve`, `fulfill`, `cancel`, `lock`, `list`.

- **`reserve`:** Autoriza equipamento/responsável e grava o intervalo identificado por UUID.
- **`fulfill`:** Exige versão e ordem executada compatível antes de vincular atendimento.
- **`cancel`:** Recusa motivo/estado inválido e reconhece replay compatível conforme contrato.

### 4.3. Reservation

[Reservation.java](../../../src/main/java/com/asagitech/management/scheduling/domain/Reservation.java)

Valida intervalo e transições RESERVED/FULFILLED/CANCELLED. Não decide sozinho se outro agregado já ocupa o mesmo horário.

**Pontos de navegação na classe/contrato:** `requireVersion`, `fulfill`, `cancel`, `requireOpen`.

### 4.4. ScheduleRepository

[ScheduleRepository.java](../../../src/main/java/com/asagitech/management/scheduling/application/ScheduleRepository.java)

Porta de consulta e escrita da agenda. Separa coordenação do caso de uso das instruções SQL.

**Pontos de navegação na classe/contrato:** `toDomain`, `lockEquipmentFront`, `find`, `insert`, `fulfill`, `cancel`, `list`.

### 4.5. JdbcScheduleRepository

[JdbcScheduleRepository.java](../../../src/main/java/com/asagitech/management/scheduling/adapters/out/persistence/JdbcScheduleRepository.java)

Implementa locks, inserção e atualizações da reserva. O trigger de agenda complementa a disputa concorrente e a compatibilidade do atendimento.

**Pontos de navegação na classe/contrato:** `lockEquipmentFront`, `find`, `insert`, `fulfill`, `cancel`, `list`, `map`.

### 4.6. OrderScheduling

[OrderScheduling.java](../../../src/main/java/com/asagitech/management/serviceorders/api/OrderScheduling.java)

Contrato de Execução para verificar se uma ordem pode atender determinada programação. Não aceita apenas uma data de conclusão.

**Pontos de navegação na classe/contrato:** `requireExecuted`.

### 4.7. JdbcOrderScheduling

[JdbcOrderScheduling.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderScheduling.java)

Bloqueia/verifica ordem e comprova equipamento, frente, estado e revisão selada para o atendimento.

**Pontos de navegação na classe/contrato:** `requireExecuted`.

## 5. Regra e execução observável

Fim posterior ao início; reservas não canceladas do mesmo equipamento não se sobrepõem. Atendimento exige ordem compatível com revisão selada e preserva versão.

**Exemplo para acompanhar no código:** Duas reservas no mesmo dia não são a mesma programação. Não associar atendimento só por data.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V8__create_service_order_schedule.sql](../../../src/main/resources/db/migration/V8__create_service_order_schedule.sql).
- [V16 — sobreposição por responsável, pedidos e histórico](../../../src/main/resources/db/migration/V16__schedule_changes_and_cancellation_requests.sql).
- [V17 — checklist, operador e origem NC](../../../src/main/resources/db/migration/V17__schedule_execution_context.sql).
- [V18 — snapshot de cada alteração](../../../src/main/resources/db/migration/V18__preserve_schedule_history_snapshot.sql).
- [V20 — PDF do atendimento](../../../src/main/resources/db/migration/V20__preserve_schedule_fulfillment_report.sql).

V20 não reescreve os atendimentos antigos. Novos atendimentos exigem mesma máquina,
frente histórica, responsável e checklist escolhido, OS COMPLETED, revisão corrente
selada e confirmada pelo executor e PDF dessa revisão. SQL direto que viole a regra
é recusado. O vínculo atendido fica imutável; retificação posterior conserva o PDF
que fundamentou a decisão. `SchedulingIntegrationIT` cobre replay, chamadas
concorrentes, rollback de outra reserva, escrita direta e retificação posterior.

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcDashboardQuery.java](../../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcDashboardQuery.java) | 115 |
| [JdbcScheduleRepository.java](../../../src/main/java/com/asagitech/management/scheduling/adapters/out/persistence/JdbcScheduleRepository.java) | 32, 39, 49, 65, 75, 84 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `concurrentReservationsRejectOverlapAndKeepSeparateIdentities`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
