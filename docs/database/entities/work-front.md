# frente_trabalho — Escopo organizacional

[Índice das entidades](README.md) · [Arquivos Java](source-map.md)

**Proprietário:** `access`. **Tabela aplicada:** `frente_trabalho`. Esta página descreve o estado real, não o modelo alvo futuro.

## 1. O que esta linha representa

Representa a frente à qual usuários podem ter acesso e equipamentos podem estar lotados. Não confundir com o equipamento ou seu histórico.

## 2. Campos: leitura do esquema e do significado

Tipos e nulabilidade abaixo vêm do DBML aplicado. Ele é exportado do PostgreSQL, mas não inclui todos os checks, índices e triggers: consulte as migrations da seção de integridade.

| Coluna | Tipo PostgreSQL | Aceita null? | Papel neste registro |
|---|---|---|---|
| `id` | `uuid` | Não | Identificador da linha; quando parte de chave composta, seu escopo inclui as outras colunas. Não concede acesso por si só. |
| `codigo` | `varchar` | Não | Código legível; a abrangência de unicidade depende das regras desta tabela. |
| `nome` | `varchar` | Não | Nome legível do conceito; a identidade relacional é dada pela chave, não pelo rótulo. |

## 3. Relações e identidade

Não há FK de saída declarada no modelo aplicado para esta tabela. Isso não dispensa a validação de contexto do caso de uso.

Referências recebidas (não significam permissão para outro módulo escrever aqui):

- [agendamento_ordem_servico.frente_trabalho_id](service-order-schedule.md) → `frente_trabalho.id`.
- [amostra_radar.frente_trabalho_id](radar-sample.md) → `frente_trabalho.id`.
- [lotacao_equipamento.frente_trabalho_id](equipment-allocation.md) → `frente_trabalho.id`.
- [ordem_servico.frente_trabalho_id](service-order.md) → `frente_trabalho.id`.
- [usuario_frente.frente_trabalho_id](user-work-front.md) → `frente_trabalho.id`.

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

Código identifica a frente no cadastro; autorização passa pela associação. Frente histórica de ordem/amostra não deve ser recalculada pela lotação atual.

**Exemplo para acompanhar no código:** Depois de transferir uma máquina, a ordem antiga continua relacionada à frente em que foi aberta.

Trace a chamada a partir da borda indicada na seção 4, encontre a validação/decisão e só então abra o adaptador para conferir as instruções SQL. Para uma consulta, identifique onde o escopo é aplicado antes de agregar ou paginar.

## 6. Integridade, transação e evolução

Migrations que mencionam a tabela; uma menção pode ser FK, trigger, leitura ou alteração — a lista não afirma que todas criam a tabela:

- [V1__create_service_order_foundation.sql](../../../src/main/resources/db/migration/V1__create_service_order_foundation.sql).
- [V8__create_service_order_schedule.sql](../../../src/main/resources/db/migration/V8__create_service_order_schedule.sql).
- [V12__create_radar_samples.sql](../../../src/main/resources/db/migration/V12__create_radar_samples.sql).

A consistência vem da composição das regras da aplicação e do banco. Um índice não autoriza o usuário; um DTO validado não prova rollback; um lock só coordena quem participa do protocolo. Para entender o limite transacional, siga o caso de uso até TransactionRunner ou a transação do adaptador de leitura.

## 7. Outras ocorrências diretas no código

Inventário por ocorrência textual exata do nome SQL em fontes Java. Serve para localizar escritores/leitores e verificar o mapa; não identifica acessos indiretos por interface nem classifica cada ocorrência como escrita.

| Arquivo | Linhas de referência na revisão documentada |
|---|---|
| [JdbcAccessAdministration.java](../../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessAdministration.java) | 31 |
| [JdbcAccessDirectory.java](../../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessDirectory.java) | 33 |
| [JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | 37 |

## 8. Evidências e estudo ativo

Em [ServiceOrderApiIT.java](../../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java), comece pelo cenário `deniesAccessFromAnotherWorkFront`. Ele exercita um fluxo relacionado; não representa uma prova isolada de todos os campos, constraints e caminhos desta tabela.

Para schema e escrita direta, consulte também [PostgresMigrationIT.java](../../../src/test/java/com/asagitech/management/PostgresMigrationIT.java). Para dependências Java, consulte [ArchitectureTest.java](../../../src/test/java/com/asagitech/management/ArchitectureTest.java).

Este trabalho é documental. Não se afirma execução nova dos testes: resultados já observados e seus limites estão em [validation.md](../../validation.md).

**Exercício:** usando o exemplo da seção 5, explique quem autoriza, quais dados mudam (ou são apenas lidos), qual validação pode recusar a operação e o que precisa permanecer preservado se a chamada for repetida.

## 9. Continue a leitura

- [Domínio, agregado e persistência](../../learning/02-domain-and-architecture.md).
- [Propriedade e contratos entre módulos](../../context-map.md).
- [Contrato HTTP e escopos](../../api-guide.md).
- [Guia mestre para apresentação](../../guia-mestre-apresentacao-backend.md).
