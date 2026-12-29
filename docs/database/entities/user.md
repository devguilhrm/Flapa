# usuario — Identidade local

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `access`. **Tabela aplicada:** `usuario`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Relaciona o sub do JWT ao usuário do produto. Não armazena senha nem emite token.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `identidade_externa` | `varchar` | Não | Sub externo associado ao usuário local; não é senha nem token. |
| `nome` | `varchar` | Não | Nome legível do conceito; a identidade relacional é dada pela chave, não pelo rótulo. |
| `ativo` | `bool` | Não | Habilitação atual do cadastro. A validação do fluxo considera esse estado. |

## 3. Relações e identidade

Não há FK de saída declarada no modelo aplicado para esta tabela. Isso não dispensa a validação de contexto do caso de uso.

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [acao_corretiva.executada_por_id](corrective-action.md) → `usuario.id`.
- [agendamento_ordem_servico.responsavel_id](service-order-schedule.md) → `usuario.id`.
- [amostra_radar.registrada_por_id](radar-sample.md) → `usuario.id`.
- [auditoria.ator_id](service-order-audit.md) → `usuario.id`.
- [confirmacao_manifesto.signatario_id](manifest-confirmation.md) → `usuario.id`.
- [dispositivo.usuario_id](device.md) → `usuario.id`.
- [historico_equipamento.ator_id](equipment-history.md) → `usuario.id`.
- [historico_nao_conformidade.ator_id](nonconformity-history.md) → `usuario.id`.
- [nao_conformidade.responsavel_id](nonconformity.md) → `usuario.id`.
- [notificacao.destinatario_id](notification.md) → `usuario.id`.
- [ordem_servico.criada_por_id](service-order.md) → `usuario.id`.
- [revisao_ordem_servico.criada_por_id](service-order-revision.md) → `usuario.id`.
- [revisao_ordem_servico.selada_por_id](service-order-revision.md) → `usuario.id`.
- [usuario_frente.usuario_id](user-work-front.md) → `usuario.id`.
- [validacao_correcao.validador_id](correction-review.md) → `usuario.id`.

A chave e as unicidades devem ser lidas na migration. UUID não implica unicidade de mês, conteúdo ou associação. Nas tabelas de vínculo, uma chave composta representa o par, não duas identidades independentes.

## 4. Código, arquivo por arquivo

Leia os arquivos abaixo na ordem proposta. A relação é funcional: uma mesma classe atende mais de uma tabela e nem toda tabela possui uma classe de domínio própria.

### 4.1. AccessCatalogController

[AccessCatalogController.java](../../../src/main/java/com/asagitech/management/access/adapters/in/http/AccessCatalogController.java)

Recebe os comandos HTTP administrativos de usuário, frente e concessão. Encaminha os records para AccessAdministration; o escopo de bootstrap é aplicado pela segurança HTTP.

**Pontos de navegação na classe/contrato:** `user`, `front`, `grant`.

### 4.2. AccessAdministration

[AccessAdministration.java](../../../src/main/java/com/asagitech/management/access/application/AccessAdministration.java)

Define os records User/WorkFront e as operações de provisionamento. Não é o usuário de domínio nem um serviço que valida JWT.

**Pontos de navegação na classe/contrato:** `createUser`, `createWorkFront`, `grantWorkFront`.

### 4.3. JdbcAccessAdministration

[JdbcAccessAdministration.java](../../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessAdministration.java)

Valida/normaliza nomes e executa os INSERTs. grantWorkFront usa ON CONFLICT DO NOTHING para tornar a associação repetida inofensiva.

**Pontos de navegação na classe/contrato:** `name`, `createUser`, `createWorkFront`, `grantWorkFront`.

### 4.4. AccessPolicy

[AccessPolicy.java](../../../src/main/java/com/asagitech/management/access/api/AccessPolicy.java)

Contrato entre módulos para obter ator ativo e exigir frente. Evita que cada caso de uso reimplemente a consulta de identidade.

**Pontos de navegação na classe/contrato:** `actor`, `requireWorkFront`.

### 4.5. JdbcAccessPolicy

[JdbcAccessPolicy.java](../../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessPolicy.java)

Traduz sub para usuario.id ativo e verifica usuario_frente. Deve ser lido antes de presumir que um JWT válido autoriza todo recurso.

**Pontos de navegação na classe/contrato:** `actor`, `requireWorkFront`, `exists`.

### 4.6. AccessQueryController

[AccessQueryController.java](../../../src/main/java/com/asagitech/management/access/adapters/in/http/AccessQueryController.java)

Expõe consultas de frentes e responsáveis. Converte projeções internas em respostas HTTP explícitas usando o mapper configurado.

**Pontos de navegação na classe/contrato:** `fronts`, `users`.

### 4.7. JdbcAccessDirectory

[JdbcAccessDirectory.java](../../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessDirectory.java)

Consulta frentes do ator e usuários ativos de uma frente autorizada. A lista de responsáveis não é uma listagem irrestrita de todas as identidades.

**Pontos de navegação na classe/contrato:** `users`, `workFronts`.

## 5. Regra e execução observável

A identidade externa é única. Fluxos operacionais exigem ativo e associação à frente; o bootstrap administrativo é uma exceção explícita, protegida por catalog:write.

**Exemplo para acompanhar no código:** Um JWT válido com sub desconhecido não autoriza abrir ordem. A correção deve acontecer no provisionamento, não falsificando ator no corpo HTTP.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V1__create_service_order_foundation.sql](../../../src/main/resources/db/migration/V1__create_service_order_foundation.sql).
- [V2__create_checklists_and_revisions.sql](../../../src/main/resources/db/migration/V2__create_checklists_and_revisions.sql).
- [V3__create_notification_inbox.sql](../../../src/main/resources/db/migration/V3__create_notification_inbox.sql).
- [V4__create_completion_and_nonconformities.sql](../../../src/main/resources/db/migration/V4__create_completion_and_nonconformities.sql).
- [V5__create_offline_operations.sql](../../../src/main/resources/db/migration/V5__create_offline_operations.sql).
- [V8__create_service_order_schedule.sql](../../../src/main/resources/db/migration/V8__create_service_order_schedule.sql).
- [V9__preserve_treatment_and_sealing_identity.sql](../../../src/main/resources/db/migration/V9__preserve_treatment_and_sealing_identity.sql).
- [V11__equipment_lifecycle.sql](../../../src/main/resources/db/migration/V11__equipment_lifecycle.sql).
- [V12__create_radar_samples.sql](../../../src/main/resources/db/migration/V12__create_radar_samples.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcAccessAdministration.java](../../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessAdministration.java) | 25 |
| [JdbcAccessDirectory.java](../../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessDirectory.java) | 24 |
| [JdbcAccessPolicy.java](../../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessPolicy.java) | 23, 36 |
| [JdbcDashboardQuery.java](../../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcDashboardQuery.java) | 145 |
| [JdbcNotificationInbox.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationInbox.java) | 42 |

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
