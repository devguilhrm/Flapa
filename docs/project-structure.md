# Arquivos e pastas

Inventário gerado por `scripts/generate_project_guide.py`. Os contratos e algoritmos estão em [API](api-guide.md) e [algoritmos](algorithms.md).

## Raiz e organização

| Caminho | Função |
|---|---|
| `pom.xml` | Java 25, dependências e ciclos Surefire/Failsafe/Spring Boot |
| `mvnw`, `mvnw.cmd`, `.mvn/wrapper/maven-wrapper.properties` | Maven Wrapper em Unix/Windows e distribuição fixada |
| `AGENTS.md` | Orientações de TDD, DDD, fronteiras e critérios contra código desnecessário |
| `README.md`, `HELP.md` | Entrada da documentação e comandos |
| `.env.example` | Referência de variáveis; sem credenciais reais e sem carregamento automático |
| `.gitignore`, `.gitattributes` | Exclusão de artefatos/segredos e convenções Git |
| `src/main/java` | Código produtivo por capacidade de negócio |
| `src/main/resources` | Configuração Spring e migrations |
| `src/test/java` | Testes rápidos e integrações reais |
| `specs/service-orders` | Especificação, plano e tarefas observáveis da fatia |
| `scripts` | Regeneração dos guias e diagramas |
| `docs` | Contexto, contratos, fórmulas e operação |
| `target` e arquivos `.log` | Saídas locais descartáveis; não são fonte de implementação |

## Código produtivo

Dependências apontam para o núcleo. `adapters/in` recebe HTTP/Kafka; `adapters/out` implementa persistência/PDF. Cada arquivo abaixo é uma classe, enum, interface ou record com consumidor concreto.

### access

Identidade local e autorização por frente.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [JdbcAccessPolicy](../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessPolicy.java) | Adaptador de saída: `JdbcAccessPolicy` | `actor`, `requireWorkFront` |
| [AccessPolicy](../src/main/java/com/asagitech/management/access/api/AccessPolicy.java) | Contrato público entre módulos: `AccessPolicy` | Contrato/tipo ou composição por injeção |

### analytics

Indicadores calculados sobre fatos centrais.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [DashboardController](../src/main/java/com/asagitech/management/analytics/adapters/in/http/DashboardController.java) | Adaptador de entrada: `DashboardController` | `calculate` |
| [JdbcDashboardQuery](../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcDashboardQuery.java) | Calcula indicadores autorizados em snapshot REPEATABLE_READ | `calculate` |
| [DashboardQuery](../src/main/java/com/asagitech/management/analytics/api/DashboardQuery.java) | Contrato público entre módulos: `DashboardQuery` | Contrato/tipo ou composição por injeção |

### catalog

Cadastros e checklist publicado.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [CatalogController](../src/main/java/com/asagitech/management/catalog/adapters/in/http/CatalogController.java) | Adaptador de entrada: `CatalogController` | `category`, `checklist`, `component`, `defect`, `equipment`, `front`, `grant`, `manufacturer`, `model`, `user` |
| [CatalogQueryController](../src/main/java/com/asagitech/management/catalog/adapters/in/http/CatalogQueryController.java) | Adaptador de entrada: `CatalogQueryController` | `checklist`, `checklists`, `classifications`, `equipment`, `fronts`, `users` |
| [JdbcCatalogCommands](../src/main/java/com/asagitech/management/catalog/adapters/out/persistence/JdbcCatalogCommands.java) | Adaptador de saída: `JdbcCatalogCommands` | `createCategory`, `createComponent`, `createDefectType`, `createEquipment`, `createManufacturer`, `createModel`, `createUser`, `createWorkFront`, `grantWorkFront`, `publishChecklist` |
| [JdbcCatalogQueries](../src/main/java/com/asagitech/management/catalog/adapters/out/persistence/JdbcCatalogQueries.java) | Adaptador de saída: `JdbcCatalogQueries` | `checklist`, `checklists`, `classifications`, `equipment`, `users`, `workFronts` |
| [CatalogCommands](../src/main/java/com/asagitech/management/catalog/api/CatalogCommands.java) | Contrato público entre módulos: `CatalogCommands` | Contrato/tipo ou composição por injeção |
| [CatalogQueries](../src/main/java/com/asagitech/management/catalog/api/CatalogQueries.java) | Contrato público entre módulos: `CatalogQueries` | Contrato/tipo ou composição por injeção |

### documents

PDF de conteúdo confirmado.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [ReportController](../src/main/java/com/asagitech/management/documents/adapters/in/http/ReportController.java) | Adaptador de entrada: `ReportController` | `ReportDetails`, `file`, `generate` |
| [PdfReportRenderer](../src/main/java/com/asagitech/management/documents/adapters/out/pdf/PdfReportRenderer.java) | Renderiza manifesto preservado em páginas PDF com PDFBox | `render` |
| [JdbcReportRepository](../src/main/java/com/asagitech/management/documents/adapters/out/persistence/JdbcReportRepository.java) | Adaptador de saída: `JdbcReportRepository` | `find`, `findForRevision`, `save`, `source` |
| [ReportRenderer](../src/main/java/com/asagitech/management/documents/application/ReportRenderer.java) | Caso de uso, porta ou projeção interna: `ReportRenderer` | Contrato/tipo ou composição por injeção |
| [ReportRepository](../src/main/java/com/asagitech/management/documents/application/ReportRepository.java) | Caso de uso, porta ou projeção interna: `ReportRepository` | Contrato/tipo ou composição por injeção |
| [ReportService](../src/main/java/com/asagitech/management/documents/application/ReportService.java) | Caso de uso, porta ou projeção interna: `ReportService` | `download`, `generate` |
| [ReportConfiguration](../src/main/java/com/asagitech/management/documents/configuration/ReportConfiguration.java) | Composição Spring de dependências: `ReportConfiguration` | Contrato/tipo ou composição por injeção |

### nonconformities

Intervenção e verificação independente.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [TreatmentController](../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/TreatmentController.java) | Adaptador de entrada: `TreatmentController` | `Assign`, `Review`, `Submit`, `assign`, `get`, `review`, `submit` |
| [JdbcTreatmentRepository](../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java) | Adaptador de saída: `JdbcTreatmentRepository` | `assign`, `executedBy`, `get`, `isCurrentCycle`, `lock`, `recordHistory`, `review`, `submit` |
| [TreatmentCommands](../src/main/java/com/asagitech/management/nonconformities/api/TreatmentCommands.java) | Contrato público entre módulos: `TreatmentCommands` | Contrato/tipo ou composição por injeção |
| [TreatmentRepository](../src/main/java/com/asagitech/management/nonconformities/application/TreatmentRepository.java) | Caso de uso, porta ou projeção interna: `TreatmentRepository` | Contrato/tipo ou composição por injeção |
| [TreatmentService](../src/main/java/com/asagitech/management/nonconformities/application/TreatmentService.java) | Caso de uso, porta ou projeção interna: `TreatmentService` | `assign`, `get`, `review`, `submit` |
| [TreatmentConfiguration](../src/main/java/com/asagitech/management/nonconformities/configuration/TreatmentConfiguration.java) | Composição Spring de dependências: `TreatmentConfiguration` | Contrato/tipo ou composição por injeção |
| [TreatmentState](../src/main/java/com/asagitech/management/nonconformities/domain/TreatmentState.java) | Regra de negócio independente de framework: `TreatmentState` | `assign`, `review`, `submit` |

### notifications

Outbox, Kafka, inbox e leitura privada.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [NotificationController](../src/main/java/com/asagitech/management/notifications/adapters/in/http/NotificationController.java) | Adaptador de entrada: `NotificationController` | `list`, `read` |
| [NotificationListener](../src/main/java/com/asagitech/management/notifications/adapters/in/kafka/NotificationListener.java) | Recebe JSON do Kafka e delega ao consumidor idempotente | `receive` |
| [NotificationPublisher](../src/main/java/com/asagitech/management/notifications/adapters/out/kafka/NotificationPublisher.java) | Publica primeiro evento pendente de cada agregado e preserva retry | `publishPending` |
| [JdbcNotificationInbox](../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationInbox.java) | Adaptador de saída: `JdbcNotificationInbox` | `receive` |
| [JdbcNotificationQueries](../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationQueries.java) | Adaptador de saída: `JdbcNotificationQueries` | `list`, `markRead` |
| [NotificationEvent](../src/main/java/com/asagitech/management/notifications/application/NotificationEvent.java) | Caso de uso, porta ou projeção interna: `NotificationEvent` | Contrato/tipo ou composição por injeção |
| [NotificationInbox](../src/main/java/com/asagitech/management/notifications/application/NotificationInbox.java) | Caso de uso, porta ou projeção interna: `NotificationInbox` | Contrato/tipo ou composição por injeção |
| [NotificationQueries](../src/main/java/com/asagitech/management/notifications/application/NotificationQueries.java) | Caso de uso, porta ou projeção interna: `NotificationQueries` | Contrato/tipo ou composição por injeção |
| [NotificationConfiguration](../src/main/java/com/asagitech/management/notifications/configuration/NotificationConfiguration.java) | Configura agendamento, retry e publicação no DLT | Contrato/tipo ou composição por injeção |

### platform

Transações, segurança, relógio e contratos compartilhados.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [JdbcEventOutbox](../src/main/java/com/asagitech/management/platform/adapters/out/persistence/JdbcEventOutbox.java) | Grava evento de revisão/NC dentro da transação de negócio | `append` |
| [BusinessException](../src/main/java/com/asagitech/management/platform/api/BusinessException.java) | Contrato público entre módulos: `BusinessException` | `code`, `kind` |
| [CanonicalManifest](../src/main/java/com/asagitech/management/platform/api/CanonicalManifest.java) | Serializa/decodifica campos UTF-8 com comprimento e calcula SHA-256 | `fields`, `from` |
| [EventOutbox](../src/main/java/com/asagitech/management/platform/api/EventOutbox.java) | Contrato público entre módulos: `EventOutbox` | Contrato/tipo ou composição por injeção |
| [InvalidTransitionException](../src/main/java/com/asagitech/management/platform/api/InvalidTransitionException.java) | Contrato público entre módulos: `InvalidTransitionException` | Contrato/tipo ou composição por injeção |
| [TransactionRunner](../src/main/java/com/asagitech/management/platform/api/TransactionRunner.java) | Contrato público entre módulos: `TransactionRunner` | Contrato/tipo ou composição por injeção |
| [ApiSecurityConfiguration](../src/main/java/com/asagitech/management/platform/configuration/ApiSecurityConfiguration.java) | Aplica JWT stateless e escopos às rotas de negócio | Contrato/tipo ou composição por injeção |
| [DatabaseTransactions](../src/main/java/com/asagitech/management/platform/configuration/DatabaseTransactions.java) | Executa transações JDBC; usa savepoint NESTED dentro da transação de sync | `execute` |
| [OpenApiConfiguration](../src/main/java/com/asagitech/management/platform/configuration/OpenApiConfiguration.java) | Composição Spring de dependências: `OpenApiConfiguration` | Contrato/tipo ou composição por injeção |
| [SecurityConfiguration](../src/main/java/com/asagitech/management/platform/configuration/SecurityConfiguration.java) | No perfil base, permite health e documentação; bloqueia negócio | Contrato/tipo ou composição por injeção |
| [TimeConfiguration](../src/main/java/com/asagitech/management/platform/configuration/TimeConfiguration.java) | Disponibiliza Clock UTC para os casos de uso | Contrato/tipo ou composição por injeção |
| [ApiExceptionHandler](../src/main/java/com/asagitech/management/platform/http/ApiExceptionHandler.java) | Traduz erros de negócio e integridade em respostas HTTP | Contrato/tipo ou composição por injeção |
| [HealthController](../src/main/java/com/asagitech/management/platform/http/HealthController.java) | Adaptador de saída: `HealthController` | `getHealth` |

### scheduling

Reserva e atendimento por ID.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [ScheduleController](../src/main/java/com/asagitech/management/scheduling/adapters/in/http/ScheduleController.java) | Adaptador de entrada: `ScheduleController` | `Cancel`, `Fulfill`, `Reserve`, `cancel`, `fulfill`, `list`, `reserve` |
| [JdbcScheduleRepository](../src/main/java/com/asagitech/management/scheduling/adapters/out/persistence/JdbcScheduleRepository.java) | Adaptador de saída: `JdbcScheduleRepository` | `cancel`, `find`, `fulfill`, `insert`, `list`, `lockEquipmentFront` |
| [ScheduleRepository](../src/main/java/com/asagitech/management/scheduling/application/ScheduleRepository.java) | Caso de uso, porta ou projeção interna: `ScheduleRepository` | Contrato/tipo ou composição por injeção |
| [ScheduleService](../src/main/java/com/asagitech/management/scheduling/application/ScheduleService.java) | Caso de uso, porta ou projeção interna: `ScheduleService` | `cancel`, `fulfill`, `list`, `reserve` |
| [ScheduleConfiguration](../src/main/java/com/asagitech/management/scheduling/configuration/ScheduleConfiguration.java) | Composição Spring de dependências: `ScheduleConfiguration` | Contrato/tipo ou composição por injeção |

### serviceorders

Ordem, execução, evidências e revisão preservada.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [CompletionController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/CompletionController.java) | Adaptador de entrada: `CompletionController` | `Confirmation`, `SealRequest`, `confirm`, `seal` |
| [EvidenceController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/EvidenceController.java) | Adaptador de entrada: `EvidenceController` | `download`, `upload` |
| [OrderController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/OrderController.java) | Adaptador de entrada: `OrderController` | `CancelOrder`, `CreateOrder`, `cancel`, `create`, `get`, `history`, `list` |
| [RevisionController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/RevisionController.java) | Adaptador de entrada: `RevisionController` | `CreateRevision`, `Rectify`, `SaveAnswers`, `content`, `create`, `get`, `pending`, `rectify`, `save` |
| [OrderOperationAdapter](../src/main/java/com/asagitech/management/serviceorders/adapters/in/operations/OrderOperationAdapter.java) | Traduz sete tipos de comando offline para os mesmos casos de uso online | `Answers`, `Cancel`, `Confirm`, `CreateRevision`, `Open`, `Rectify`, `Seal`, `authorizeReplay`, `execute` |
| [JdbcCompletionRepository](../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | Adaptador de saída: `JdbcCompletionRepository` | `confirm`, `seal` |
| [JdbcOrderRepository](../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderRepository.java) | Adaptador de saída: `JdbcOrderRepository` | `cancel`, `find`, `history`, `insert`, `list`, `lockEquipmentWorkFront`, `recordEvent` |
| [JdbcRevisionRepository](../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java) | Adaptador de saída: `JdbcRevisionRepository` | `addEvidence`, `answers`, `content`, `create`, `evidence`, `evidenceExists`, `get`, `incrementVersion`, `items`, `lock`, `rectify`, `saveAnswers` |
| [OrderOperationExecutor](../src/main/java/com/asagitech/management/serviceorders/api/OrderOperationExecutor.java) | Contrato público entre módulos: `OrderOperationExecutor` | Contrato/tipo ou composição por injeção |
| [CompletionRepository](../src/main/java/com/asagitech/management/serviceorders/application/CompletionRepository.java) | Caso de uso, porta ou projeção interna: `CompletionRepository` | Contrato/tipo ou composição por injeção |
| [CompletionService](../src/main/java/com/asagitech/management/serviceorders/application/CompletionService.java) | Caso de uso, porta ou projeção interna: `CompletionService` | `confirm`, `seal` |
| [EvidenceFile](../src/main/java/com/asagitech/management/serviceorders/application/EvidenceFile.java) | Caso de uso, porta ou projeção interna: `EvidenceFile` | Contrato/tipo ou composição por injeção |
| [EvidenceService](../src/main/java/com/asagitech/management/serviceorders/application/EvidenceService.java) | Caso de uso, porta ou projeção interna: `EvidenceService` | `download`, `upload` |
| [OrderDetails](../src/main/java/com/asagitech/management/serviceorders/application/OrderDetails.java) | Caso de uso, porta ou projeção interna: `OrderDetails` | Contrato/tipo ou composição por injeção |
| [OrderRepository](../src/main/java/com/asagitech/management/serviceorders/application/OrderRepository.java) | Caso de uso, porta ou projeção interna: `OrderRepository` | Contrato/tipo ou composição por injeção |
| [OrderService](../src/main/java/com/asagitech/management/serviceorders/application/OrderService.java) | Caso de uso, porta ou projeção interna: `OrderService` | `cancel`, `create`, `get`, `history`, `list` |
| [RevisionDetails](../src/main/java/com/asagitech/management/serviceorders/application/RevisionDetails.java) | Caso de uso, porta ou projeção interna: `RevisionDetails` | `Response` |
| [RevisionRepository](../src/main/java/com/asagitech/management/serviceorders/application/RevisionRepository.java) | Caso de uso, porta ou projeção interna: `RevisionRepository` | Contrato/tipo ou composição por injeção |
| [RevisionService](../src/main/java/com/asagitech/management/serviceorders/application/RevisionService.java) | Caso de uso, porta ou projeção interna: `RevisionService` | `content`, `create`, `get`, `pending`, `rectify`, `save` |
| [OrderConfiguration](../src/main/java/com/asagitech/management/serviceorders/configuration/OrderConfiguration.java) | Composição Spring de dependências: `OrderConfiguration` | Contrato/tipo ou composição por injeção |
| [ChecklistCompletion](../src/main/java/com/asagitech/management/serviceorders/domain/ChecklistCompletion.java) | Regra de negócio independente de framework: `ChecklistCompletion` | `Answer`, `Item`, `pending` |
| [ServiceOrder](../src/main/java/com/asagitech/management/serviceorders/domain/ServiceOrder.java) | Regra de negócio independente de framework: `ServiceOrder` | `cancel`, `cancellationReason`, `cancelledAt`, `equipmentId`, `id`, `openedAt`, `status` |

### synchronization

Comando offline e recibo durável.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [SyncController](../src/main/java/com/asagitech/management/synchronization/adapters/in/http/SyncController.java) | Adaptador de entrada: `SyncController` | `Device`, `Operation`, `apply`, `register` |
| [JdbcSyncOperations](../src/main/java/com/asagitech/management/synchronization/adapters/out/persistence/JdbcSyncOperations.java) | Bloqueia dispositivo, verifica hash/dependência e persiste recibo após comando/savepoint | `apply`, `register` |
| [SyncOperations](../src/main/java/com/asagitech/management/synchronization/api/SyncOperations.java) | Contrato público entre módulos: `SyncOperations` | Contrato/tipo ou composição por injeção |

A inicialização reside em [ManagementApplication](../src/main/java/com/asagitech/management/ManagementApplication.java).

## Recursos e testes

| Arquivo | Função |
|---|---|
| [application-base.properties](../src/main/resources/application-base.properties) | Perfil sem DataSource; funções de negócio desativadas |
| [application.properties](../src/main/resources/application.properties) | Configuração de datasource, Kafka, multipart e nome da aplicação |
| [V1__create_service_order_foundation.sql](../src/main/resources/db/migration/V1__create_service_order_foundation.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V2__create_checklists_and_revisions.sql](../src/main/resources/db/migration/V2__create_checklists_and_revisions.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V3__create_notification_inbox.sql](../src/main/resources/db/migration/V3__create_notification_inbox.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V4__create_completion_and_nonconformities.sql](../src/main/resources/db/migration/V4__create_completion_and_nonconformities.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V5__create_offline_operations.sql](../src/main/resources/db/migration/V5__create_offline_operations.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V6__create_immutable_reports.sql](../src/main/resources/db/migration/V6__create_immutable_reports.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V7__strengthen_history_and_rectification.sql](../src/main/resources/db/migration/V7__strengthen_history_and_rectification.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V8__create_service_order_schedule.sql](../src/main/resources/db/migration/V8__create_service_order_schedule.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V9__preserve_treatment_and_sealing_identity.sql](../src/main/resources/db/migration/V9__preserve_treatment_and_sealing_identity.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [ArchitectureTest](../src/test/java/com/asagitech/management/ArchitectureTest.java) | Teste Surefire de comportamento/arquitetura |
| [CanonicalManifestTest](../src/test/java/com/asagitech/management/platform/CanonicalManifestTest.java) | Teste Surefire de comportamento/arquitetura |
| [HealthHttpTest](../src/test/java/com/asagitech/management/platform/HealthHttpTest.java) | Teste Surefire de comportamento/arquitetura |
| [OpenApiDisabledHttpTest](../src/test/java/com/asagitech/management/platform/OpenApiDisabledHttpTest.java) | Teste Surefire de comportamento/arquitetura |
| [OpenApiHttpTest](../src/test/java/com/asagitech/management/platform/OpenApiHttpTest.java) | Teste Surefire de comportamento/arquitetura |
| [PostgresMigrationIT](../src/test/java/com/asagitech/management/PostgresMigrationIT.java) | Integração Failsafe com PostgreSQL |
| [ServiceOrderApiIT](../src/test/java/com/asagitech/management/ServiceOrderApiIT.java) | Integração Failsafe com PostgreSQL |
| [ChecklistCompletionTest](../src/test/java/com/asagitech/management/serviceorders/domain/ChecklistCompletionTest.java) | Teste Surefire de comportamento/arquitetura |
| [ServiceOrderTest](../src/test/java/com/asagitech/management/serviceorders/domain/ServiceOrderTest.java) | Teste Surefire de comportamento/arquitetura |

## Documentação e ferramentas

| Arquivo | Função |
|---|---|
| [docs/algorithms.md](../docs/algorithms.md) | Algoritmos e indicadores |
| [docs/api-guide.md](../docs/api-guide.md) | Contrato HTTP |
| [docs/architecture.md](../docs/architecture.md) | Arquitetura |
| [docs/commit-guide.md](../docs/commit-guide.md) | Convenções de commit |
| [docs/database/applied-model.dbml](../docs/database/applied-model.dbml) | Modelo aplicado/exportado |
| [docs/database/applied-model.mmd](../docs/database/applied-model.mmd) | Modelo aplicado/exportado |
| [docs/database/target-model.dbml](../docs/database/target-model.dbml) | Modelo alvo expandido |
| [docs/database/target-model.mmd](../docs/database/target-model.mmd) | Modelo alvo expandido |
| [docs/database-guide.md](../docs/database-guide.md) | Banco, 3FN e migração |
| [docs/diagrams/architecture.mmd](../docs/diagrams/architecture.mmd) | Diagrama de arquitetura/fluxo |
| [docs/diagrams/offline-sequence.mmd](../docs/diagrams/offline-sequence.mmd) | Diagrama de arquitetura/fluxo |
| [docs/diagrams/workflow.mmd](../docs/diagrams/workflow.mmd) | Diagrama de arquitetura/fluxo |
| [docs/features.md](../docs/features.md) | Features do MVP |
| [docs/implementation-prompt.md](../docs/implementation-prompt.md) | Superprompt — backend FLAPA em Spring Boot |
| [docs/offline-guide.md](../docs/offline-guide.md) | APK e sincronização offline |
| [docs/operations.md](../docs/operations.md) | Execução, testes e operação |
| [docs/swagger-guide.md](../docs/swagger-guide.md) | Swagger e OpenAPI |
| [docs/validation.md](../docs/validation.md) | Validação observada |
| [specs/service-orders/plan.md](../specs/service-orders/plan.md) | Plano aplicado |
| [specs/service-orders/spec.md](../specs/service-orders/spec.md) | Fluxo operacional de ordens de serviço |
| [specs/service-orders/tasks.md](../specs/service-orders/tasks.md) | Trabalho e evidência |
| [specs/swagger/spec.md](../specs/swagger/spec.md) | Documentação interativa do contrato HTTP |
| [scripts/generate_database_diagram.py](../scripts/generate_database_diagram.py) | Ferramenta local de regeneração |
| [scripts/generate_project_guide.py](../scripts/generate_project_guide.py) | Ferramenta local de regeneração |

Regenerar: `python scripts/generate_project_guide.py`. Novas classes precisam de responsabilidade real, contrato quando necessário e testes de comportamento; não criar camadas vazias para preencher uma árvore.
