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

Identidade local, provisionamento e autorização por frente.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [AccessCatalogController](../src/main/java/com/asagitech/management/access/adapters/in/http/AccessCatalogController.java) | Adaptador de entrada: `AccessCatalogController` | `front`, `grant`, `user` |
| [AccessQueryController](../src/main/java/com/asagitech/management/access/adapters/in/http/AccessQueryController.java) | Adaptador de entrada: `AccessQueryController` | `fronts`, `users` |
| [AccessResponses](../src/main/java/com/asagitech/management/access/adapters/in/http/AccessResponses.java) | Adaptador de entrada: `AccessResponses` | `User`, `WorkFront` |
| [MvpDirectoryController](../src/main/java/com/asagitech/management/access/adapters/in/http/MvpDirectoryController.java) | Adaptador de entrada: `MvpDirectoryController` | `Directory`, `directory` |
| [JdbcAccessAdministration](../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessAdministration.java) | Adaptador de saída: `JdbcAccessAdministration` | `createUser`, `createWorkFront`, `grantWorkFront` |
| [JdbcAccessDirectory](../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessDirectory.java) | Adaptador de saída: `JdbcAccessDirectory` | `users`, `workFronts` |
| [JdbcAccessPolicy](../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessPolicy.java) | Adaptador de saída: `JdbcAccessPolicy` | `actor`, `managersOf`, `manages`, `requireManager`, `requireOwnership`, `requireWorkFront` |
| [JdbcDeclaredActorDirectory](../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcDeclaredActorDirectory.java) | Adaptador de saída: `JdbcDeclaredActorDirectory` | `activeSubject` |
| [JdbcOperationalDirectory](../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcOperationalDirectory.java) | Adaptador de saída: `JdbcOperationalDirectory` | `users` |
| [MvpDirectoryBootstrap](../src/main/java/com/asagitech/management/access/adapters/out/persistence/MvpDirectoryBootstrap.java) | Adaptador de saída: `MvpDirectoryBootstrap` | `run` |
| [AccessPolicy](../src/main/java/com/asagitech/management/access/api/AccessPolicy.java) | Contrato público entre módulos: `AccessPolicy` | Contrato/tipo ou composição por injeção |
| [AccessAdministration](../src/main/java/com/asagitech/management/access/application/AccessAdministration.java) | Caso de uso, porta ou projeção interna: `AccessAdministration` | Contrato/tipo ou composição por injeção |
| [AccessAdministrationService](../src/main/java/com/asagitech/management/access/application/AccessAdministrationService.java) | Caso de uso, porta ou projeção interna: `AccessAdministrationService` | `createUser`, `createWorkFront`, `grantWorkFront` |
| [AccessDirectory](../src/main/java/com/asagitech/management/access/application/AccessDirectory.java) | Caso de uso, porta ou projeção interna: `AccessDirectory` | Contrato/tipo ou composição por injeção |
| [OperationalDirectory](../src/main/java/com/asagitech/management/access/application/OperationalDirectory.java) | Caso de uso, porta ou projeção interna: `OperationalDirectory` | Contrato/tipo ou composição por injeção |
| [AccessConfiguration](../src/main/java/com/asagitech/management/access/configuration/AccessConfiguration.java) | Composição Spring de dependências: `AccessConfiguration` | Contrato/tipo ou composição por injeção |

### analytics

Indicadores calculados sobre fatos centrais.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [DashboardController](../src/main/java/com/asagitech/management/analytics/adapters/in/http/DashboardController.java) | Adaptador de entrada: `DashboardController` | `calculate` |
| [DashboardResponses](../src/main/java/com/asagitech/management/analytics/adapters/in/http/DashboardResponses.java) | Adaptador de entrada: `DashboardResponses` | `Activity`, `Dashboard`, `EquipmentRank`, `Productivity`, `Recurrence`, `Reliability`, `Schedule` |
| [RadarController](../src/main/java/com/asagitech/management/analytics/adapters/in/http/RadarController.java) | Adaptador de entrada: `RadarController` | `CauseInput`, `Input`, `calculate`, `get`, `record` |
| [JdbcDashboardQuery](../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcDashboardQuery.java) | Calcula indicadores autorizados em snapshot REPEATABLE_READ | `calculate` |
| [JdbcRadarStore](../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcRadarStore.java) | Adaptador de saída: `JdbcRadarStore` | `find`, `insert`, `list` |
| [DashboardQuery](../src/main/java/com/asagitech/management/analytics/api/DashboardQuery.java) | Contrato público entre módulos: `DashboardQuery` | Contrato/tipo ou composição por injeção |
| [RadarService](../src/main/java/com/asagitech/management/analytics/application/RadarService.java) | Caso de uso, porta ou projeção interna: `RadarService` | `calculate`, `get`, `record` |
| [RadarStore](../src/main/java/com/asagitech/management/analytics/application/RadarStore.java) | Caso de uso, porta ou projeção interna: `RadarStore` | Contrato/tipo ou composição por injeção |
| [RadarConfiguration](../src/main/java/com/asagitech/management/analytics/configuration/RadarConfiguration.java) | Composição Spring de dependências: `RadarConfiguration` | Contrato/tipo ou composição por injeção |
| [RadarMetrics](../src/main/java/com/asagitech/management/analytics/domain/RadarMetrics.java) | Regra de negócio independente de framework: `RadarMetrics` | `Cause`, `Entry`, `EquipmentGroup`, `Group`, `Result`, `Sample`, `Series`, `Totals`, `pareto`, `paretoEquipment`, `reliability`, `totals` |

### checklists

Definições, publicação versionada e elegibilidade de checklist.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [ChecklistController](../src/main/java/com/asagitech/management/checklists/adapters/in/http/ChecklistController.java) | Adaptador de entrada: `ChecklistController` | `checklist` |
| [ChecklistDraftController](../src/main/java/com/asagitech/management/checklists/adapters/in/http/ChecklistDraftController.java) | Adaptador de entrada: `ChecklistDraftController` | `Save`, `get`, `list`, `save` |
| [ChecklistQueryController](../src/main/java/com/asagitech/management/checklists/adapters/in/http/ChecklistQueryController.java) | Adaptador de entrada: `ChecklistQueryController` | `catalog`, `checklist`, `checklists`, `version` |
| [ChecklistResponses](../src/main/java/com/asagitech/management/checklists/adapters/in/http/ChecklistResponses.java) | Adaptador de entrada: `ChecklistResponses` | `CatalogGroup`, `CatalogItem`, `CatalogSummary`, `CatalogVersion`, `Details`, `Item`, `Summary` |
| [JdbcChecklistDefinition](../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistDefinition.java) | Adaptador de saída: `JdbcChecklistDefinition` | `eligible`, `items` |
| [JdbcChecklistDraftRepository](../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistDraftRepository.java) | Adaptador de saída: `JdbcChecklistDraftRepository` | `append`, `current`, `list`, `lock`, `published`, `version` |
| [JdbcChecklistQueries](../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistQueries.java) | Adaptador de saída: `JdbcChecklistQueries` | `catalog`, `checklist`, `checklists`, `version` |
| [JdbcChecklistRepository](../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistRepository.java) | Adaptador de saída: `JdbcChecklistRepository` | `store` |
| [ChecklistDefinition](../src/main/java/com/asagitech/management/checklists/api/ChecklistDefinition.java) | Contrato público entre módulos: `ChecklistDefinition` | Contrato/tipo ou composição por injeção |
| [ChecklistDraft](../src/main/java/com/asagitech/management/checklists/application/ChecklistDraft.java) | Caso de uso, porta ou projeção interna: `ChecklistDraft` | Contrato/tipo ou composição por injeção |
| [ChecklistDraftRepository](../src/main/java/com/asagitech/management/checklists/application/ChecklistDraftRepository.java) | Caso de uso, porta ou projeção interna: `ChecklistDraftRepository` | Contrato/tipo ou composição por injeção |
| [ChecklistDraftService](../src/main/java/com/asagitech/management/checklists/application/ChecklistDraftService.java) | Caso de uso, porta ou projeção interna: `ChecklistDraftService` | `get`, `list`, `save` |
| [ChecklistPublication](../src/main/java/com/asagitech/management/checklists/application/ChecklistPublication.java) | Caso de uso, porta ou projeção interna: `ChecklistPublication` | Contrato/tipo ou composição por injeção |
| [ChecklistQueries](../src/main/java/com/asagitech/management/checklists/application/ChecklistQueries.java) | Caso de uso, porta ou projeção interna: `ChecklistQueries` | Contrato/tipo ou composição por injeção |
| [ChecklistRepository](../src/main/java/com/asagitech/management/checklists/application/ChecklistRepository.java) | Caso de uso, porta ou projeção interna: `ChecklistRepository` | Contrato/tipo ou composição por injeção |
| [ChecklistService](../src/main/java/com/asagitech/management/checklists/application/ChecklistService.java) | Caso de uso, porta ou projeção interna: `ChecklistService` | `publish` |
| [ChecklistConfiguration](../src/main/java/com/asagitech/management/checklists/configuration/ChecklistConfiguration.java) | Composição Spring de dependências: `ChecklistConfiguration` | Contrato/tipo ou composição por injeção |
| [ChecklistVersion](../src/main/java/com/asagitech/management/checklists/domain/ChecklistVersion.java) | Regra de negócio independente de framework: `ChecklistVersion` | `Group`, `Item`, `addGroup`, `groups`, `id`, `publicationFingerprint`, `publish`, `requireObservationsForNewPublication` |

### documents

PDF de conteúdo confirmado.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [ReportController](../src/main/java/com/asagitech/management/documents/adapters/in/http/ReportController.java) | Adaptador de entrada: `ReportController` | `ReportDetails`, `file`, `generate` |
| [PdfReportRenderer](../src/main/java/com/asagitech/management/documents/adapters/out/pdf/PdfReportRenderer.java) | Renderiza manifesto preservado em páginas PDF com PDFBox | `render` |
| [JdbcReportRepository](../src/main/java/com/asagitech/management/documents/adapters/out/persistence/JdbcReportRepository.java) | Adaptador de saída: `JdbcReportRepository` | `find`, `findForRevision`, `requireAvailable`, `save`, `source` |
| [RevisionReports](../src/main/java/com/asagitech/management/documents/api/RevisionReports.java) | Contrato público entre módulos: `RevisionReports` | Contrato/tipo ou composição por injeção |
| [ReportRenderer](../src/main/java/com/asagitech/management/documents/application/ReportRenderer.java) | Caso de uso, porta ou projeção interna: `ReportRenderer` | Contrato/tipo ou composição por injeção |
| [ReportRepository](../src/main/java/com/asagitech/management/documents/application/ReportRepository.java) | Caso de uso, porta ou projeção interna: `ReportRepository` | Contrato/tipo ou composição por injeção |
| [ReportService](../src/main/java/com/asagitech/management/documents/application/ReportService.java) | Caso de uso, porta ou projeção interna: `ReportService` | `download`, `generate` |
| [ReportConfiguration](../src/main/java/com/asagitech/management/documents/configuration/ReportConfiguration.java) | Composição Spring de dependências: `ReportConfiguration` | Contrato/tipo ou composição por injeção |

### fleet

Equipamentos, referências de frota, lotação e histórico.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [EquipmentController](../src/main/java/com/asagitech/management/fleet/adapters/in/http/EquipmentController.java) | Adaptador de entrada: `EquipmentController` | `Edit`, `LifecycleChange`, `OperationalStateChange`, `Transfer`, `audit`, `deactivate`, `declareState`, `edit`, `get`, `history`, `reactivate`, `references`, `transfer` |
| [EquipmentReleaseController](../src/main/java/com/asagitech/management/fleet/adapters/in/http/EquipmentReleaseController.java) | Adaptador de entrada: `EquipmentReleaseController` | `status` |
| [FleetCatalogController](../src/main/java/com/asagitech/management/fleet/adapters/in/http/FleetCatalogController.java) | Adaptador de entrada: `FleetCatalogController` | `category`, `equipment`, `manufacturer`, `model` |
| [FleetQueryController](../src/main/java/com/asagitech/management/fleet/adapters/in/http/FleetQueryController.java) | Adaptador de entrada: `FleetQueryController` | `equipment` |
| [FleetResponses](../src/main/java/com/asagitech/management/fleet/adapters/in/http/FleetResponses.java) | Adaptador de entrada: `FleetResponses` | `EquipmentSummary`, `HistoryEvent`, `Reference` |
| [ModelMeterPolicyController](../src/main/java/com/asagitech/management/fleet/adapters/in/http/ModelMeterPolicyController.java) | Adaptador de entrada: `ModelMeterPolicyController` | `Command`, `current`, `record` |
| [JdbcEquipmentAccess](../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentAccess.java) | Adaptador de saída: `JdbcEquipmentAccess` | `current`, `lock`, `lockActive` |
| [JdbcEquipmentRepository](../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentRepository.java) | Adaptador de saída: `JdbcEquipmentRepository` | `allocations`, `find`, `history`, `insert`, `matches`, `references`, `save` |
| [JdbcFleetCatalogCommands](../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcFleetCatalogCommands.java) | Adaptador de saída: `JdbcFleetCatalogCommands` | `createCategory`, `createManufacturer`, `createModel` |
| [JdbcFleetQueries](../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcFleetQueries.java) | Adaptador de saída: `JdbcFleetQueries` | `equipment` |
| [JdbcModelMeterPolicyRepository](../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcModelMeterPolicyRepository.java) | Adaptador de saída: `JdbcModelMeterPolicyRepository` | `append`, `current`, `find`, `lockModel` |
| [JdbcReleaseRepository](../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcReleaseRepository.java) | Adaptador de saída: `JdbcReleaseRepository` | `Snapshot`, `count`, `find`, `history`, `insert`, `latest` |
| [EquipmentAccess](../src/main/java/com/asagitech/management/fleet/api/EquipmentAccess.java) | Contrato público entre módulos: `EquipmentAccess` | Contrato/tipo ou composição por injeção |
| [EquipmentReleaseDecisions](../src/main/java/com/asagitech/management/fleet/api/EquipmentReleaseDecisions.java) | Contrato público entre módulos: `EquipmentReleaseDecisions` | Contrato/tipo ou composição por injeção |
| [MeterConfiguration](../src/main/java/com/asagitech/management/fleet/api/MeterConfiguration.java) | Contrato público entre módulos: `MeterConfiguration` | `unconfigured` |
| [EquipmentReleaseService](../src/main/java/com/asagitech/management/fleet/application/EquipmentReleaseService.java) | Caso de uso, porta ou projeção interna: `EquipmentReleaseService` | `decide`, `status` |
| [EquipmentRepository](../src/main/java/com/asagitech/management/fleet/application/EquipmentRepository.java) | Caso de uso, porta ou projeção interna: `EquipmentRepository` | Contrato/tipo ou composição por injeção |
| [EquipmentService](../src/main/java/com/asagitech/management/fleet/application/EquipmentService.java) | Caso de uso, porta ou projeção interna: `EquipmentService` | `audit`, `create`, `deactivate`, `declareState`, `edit`, `get`, `history`, `reactivate`, `references`, `transfer` |
| [FleetCatalogCommands](../src/main/java/com/asagitech/management/fleet/application/FleetCatalogCommands.java) | Caso de uso, porta ou projeção interna: `FleetCatalogCommands` | Contrato/tipo ou composição por injeção |
| [FleetQueries](../src/main/java/com/asagitech/management/fleet/application/FleetQueries.java) | Caso de uso, porta ou projeção interna: `FleetQueries` | `hasNext` |
| [ModelMeterPolicyRepository](../src/main/java/com/asagitech/management/fleet/application/ModelMeterPolicyRepository.java) | Caso de uso, porta ou projeção interna: `ModelMeterPolicyRepository` | Contrato/tipo ou composição por injeção |
| [ModelMeterPolicyService](../src/main/java/com/asagitech/management/fleet/application/ModelMeterPolicyService.java) | Caso de uso, porta ou projeção interna: `ModelMeterPolicyService` | `current`, `record` |
| [ReleaseRepository](../src/main/java/com/asagitech/management/fleet/application/ReleaseRepository.java) | Caso de uso, porta ou projeção interna: `ReleaseRepository` | Contrato/tipo ou composição por injeção |
| [FleetConfiguration](../src/main/java/com/asagitech/management/fleet/configuration/FleetConfiguration.java) | Composição Spring de dependências: `FleetConfiguration` | Contrato/tipo ou composição por injeção |
| [Equipment](../src/main/java/com/asagitech/management/fleet/domain/Equipment.java) | Regra de negócio independente de framework: `Equipment` | `deactivate`, `declareState`, `edit`, `reactivate`, `recordReleaseDecision`, `requireActive`, `requireVersion`, `transfer` |
| [EquipmentIdentification](../src/main/java/com/asagitech/management/fleet/domain/EquipmentIdentification.java) | Regra de negócio independente de framework: `EquipmentIdentification` | `empty` |
| [OperationalDecision](../src/main/java/com/asagitech/management/fleet/domain/OperationalDecision.java) | Regra de negócio independente de framework: `OperationalDecision` | `effectiveReason` |

### nonconformities

Intervenção e verificação independente.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [ClassificationController](../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/ClassificationController.java) | Adaptador de entrada: `ClassificationController` | `component`, `defect` |
| [ClassificationQueryController](../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/ClassificationQueryController.java) | Adaptador de entrada: `ClassificationQueryController` | `classifications` |
| [TreatmentController](../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/TreatmentController.java) | Adaptador de entrada: `TreatmentController` | `Assign`, `LinkReinspection`, `Review`, `Submit`, `assign`, `candidates`, `evidence`, `get`, `link`, `list`, `review`, `submit`, `submitEvidence` |
| [TreatmentResponses](../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/TreatmentResponses.java) | Adaptador de entrada: `TreatmentResponses` | `Action`, `Classification`, `CorrectionEvidence`, `Cycle`, `Decision`, `Details`, `HistoryEvent`, `Reinspection`, `ReinspectionCandidate` |
| [JdbcClassificationCatalog](../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcClassificationCatalog.java) | Adaptador de saída: `JdbcClassificationCatalog` | `createComponent`, `createDefectType` |
| [JdbcClassificationQueries](../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcClassificationQueries.java) | Adaptador de saída: `JdbcClassificationQueries` | `classifications` |
| [JdbcEquipmentImpediments](../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcEquipmentImpediments.java) | Adaptador de saída: `JdbcEquipmentImpediments` | `forEquipment` |
| [JdbcNonconformityRegistration](../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcNonconformityRegistration.java) | Adaptador de saída: `JdbcNonconformityRegistration` | `register` |
| [JdbcTreatmentRepository](../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java) | Adaptador de saída: `JdbcTreatmentRepository` | `assign`, `count`, `cycle`, `eligibleReinspection`, `evidence`, `get`, `linkReinspection`, `list`, `load`, `lock`, `recordHistory`, `reinspectionCandidates`, `reinspectionLinked`, `review`, `submit` |
| [EquipmentImpediments](../src/main/java/com/asagitech/management/nonconformities/api/EquipmentImpediments.java) | Contrato público entre módulos: `EquipmentImpediments` | Contrato/tipo ou composição por injeção |
| [NonconformityRegistration](../src/main/java/com/asagitech/management/nonconformities/api/NonconformityRegistration.java) | Contrato público entre módulos: `NonconformityRegistration` | Contrato/tipo ou composição por injeção |
| [TreatmentCommands](../src/main/java/com/asagitech/management/nonconformities/api/TreatmentCommands.java) | Contrato público entre módulos: `TreatmentCommands` | `content` |
| [TreatmentFilter](../src/main/java/com/asagitech/management/nonconformities/api/TreatmentFilter.java) | Contrato público entre módulos: `TreatmentFilter` | Contrato/tipo ou composição por injeção |
| [ClassificationCatalog](../src/main/java/com/asagitech/management/nonconformities/application/ClassificationCatalog.java) | Caso de uso, porta ou projeção interna: `ClassificationCatalog` | Contrato/tipo ou composição por injeção |
| [ClassificationQueries](../src/main/java/com/asagitech/management/nonconformities/application/ClassificationQueries.java) | Caso de uso, porta ou projeção interna: `ClassificationQueries` | Contrato/tipo ou composição por injeção |
| [TreatmentRepository](../src/main/java/com/asagitech/management/nonconformities/application/TreatmentRepository.java) | Caso de uso, porta ou projeção interna: `TreatmentRepository` | Contrato/tipo ou composição por injeção |
| [TreatmentService](../src/main/java/com/asagitech/management/nonconformities/application/TreatmentService.java) | Caso de uso, porta ou projeção interna: `TreatmentService` | `assign`, `count`, `evidence`, `get`, `linkReinspection`, `list`, `reinspectionCandidates`, `review`, `submit` |
| [TreatmentConfiguration](../src/main/java/com/asagitech/management/nonconformities/configuration/TreatmentConfiguration.java) | Composição Spring de dependências: `TreatmentConfiguration` | Contrato/tipo ou composição por injeção |
| [Nonconformity](../src/main/java/com/asagitech/management/nonconformities/domain/Nonconformity.java) | Regra de negócio independente de framework: `Nonconformity` | `assign`, `requireVersion`, `review`, `submit` |
| [TreatmentCycle](../src/main/java/com/asagitech/management/nonconformities/domain/TreatmentCycle.java) | Regra de negócio independente de framework: `TreatmentCycle` | `requireReviewable` |
| [TreatmentState](../src/main/java/com/asagitech/management/nonconformities/domain/TreatmentState.java) | Regra de negócio independente de framework: `TreatmentState` | `assign`, `review`, `submit` |

### notifications

Outbox, Kafka, inbox e leitura privada.

Na E7, NotificationPreferenceController/NotificationPreferences/JdbcNotificationPreferences
oferecem preferências privadas/versionadas. NotificationController/JdbcNotificationQueries
consultam caixa com filtros/totais, leitura explícita e resumo central autorizado.
As entradas HTTP não alteram a audiência preservada do evento. Contrato, consumidores e
política de legado estão em [matriz E7](../specs/005-mvp-full-integration/e7-events.md).

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [NotificationController](../src/main/java/com/asagitech/management/notifications/adapters/in/http/NotificationController.java) | Adaptador de entrada: `NotificationController` | `list`, `read` |
| [NotificationResponses](../src/main/java/com/asagitech/management/notifications/adapters/in/http/NotificationResponses.java) | Adaptador de entrada: `NotificationResponses` | `Notification` |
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
| [DeclaredActorDirectory](../src/main/java/com/asagitech/management/platform/api/DeclaredActorDirectory.java) | Contrato público entre módulos: `DeclaredActorDirectory` | Contrato/tipo ou composição por injeção |
| [EventOutbox](../src/main/java/com/asagitech/management/platform/api/EventOutbox.java) | Contrato público entre módulos: `EventOutbox` | Contrato/tipo ou composição por injeção |
| [HttpActor](../src/main/java/com/asagitech/management/platform/api/HttpActor.java) | Contrato público entre módulos: `HttpActor` | Contrato/tipo ou composição por injeção |
| [ImageVerification](../src/main/java/com/asagitech/management/platform/api/ImageVerification.java) | Contrato público entre módulos: `ImageVerification` | `mediaType` |
| [InvalidTransitionException](../src/main/java/com/asagitech/management/platform/api/InvalidTransitionException.java) | Contrato público entre módulos: `InvalidTransitionException` | Contrato/tipo ou composição por injeção |
| [TransactionRunner](../src/main/java/com/asagitech/management/platform/api/TransactionRunner.java) | Contrato público entre módulos: `TransactionRunner` | Contrato/tipo ou composição por injeção |
| [ApiSecurityConfiguration](../src/main/java/com/asagitech/management/platform/configuration/ApiSecurityConfiguration.java) | Aplica JWT stateless e escopos às rotas de negócio | Contrato/tipo ou composição por injeção |
| [DatabaseTransactions](../src/main/java/com/asagitech/management/platform/configuration/DatabaseTransactions.java) | Executa transações JDBC; usa savepoint NESTED dentro da transação de sync | `execute` |
| [HttpActorConfiguration](../src/main/java/com/asagitech/management/platform/configuration/HttpActorConfiguration.java) | Composição Spring de dependências: `HttpActorConfiguration` | `addArgumentResolvers` |
| [MvpOpenApiConfiguration](../src/main/java/com/asagitech/management/platform/configuration/MvpOpenApiConfiguration.java) | Composição Spring de dependências: `MvpOpenApiConfiguration` | Contrato/tipo ou composição por injeção |
| [MvpSecurityConfiguration](../src/main/java/com/asagitech/management/platform/configuration/MvpSecurityConfiguration.java) | Composição Spring de dependências: `MvpSecurityConfiguration` | Contrato/tipo ou composição por injeção |
| [OpenApiConfiguration](../src/main/java/com/asagitech/management/platform/configuration/OpenApiConfiguration.java) | Composição Spring de dependências: `OpenApiConfiguration` | Contrato/tipo ou composição por injeção |
| [SecurityConfiguration](../src/main/java/com/asagitech/management/platform/configuration/SecurityConfiguration.java) | No perfil base, permite health e documentação; bloqueia negócio | Contrato/tipo ou composição por injeção |
| [TimeConfiguration](../src/main/java/com/asagitech/management/platform/configuration/TimeConfiguration.java) | Disponibiliza Clock UTC para os casos de uso | Contrato/tipo ou composição por injeção |
| [ApiError](../src/main/java/com/asagitech/management/platform/http/ApiError.java) | Adaptador de saída: `ApiError` | `FieldError` |
| [ApiExceptionHandler](../src/main/java/com/asagitech/management/platform/http/ApiExceptionHandler.java) | Traduz erros de negócio e integridade em respostas HTTP | Contrato/tipo ou composição por injeção |
| [ApiSecurityErrors](../src/main/java/com/asagitech/management/platform/http/ApiSecurityErrors.java) | Adaptador de saída: `ApiSecurityErrors` | `commence`, `handle` |
| [HealthController](../src/main/java/com/asagitech/management/platform/http/HealthController.java) | Adaptador de saída: `HealthController` | `getHealth` |
| [HttpActorResolver](../src/main/java/com/asagitech/management/platform/http/HttpActorResolver.java) | Adaptador de saída: `HttpActorResolver` | `resolveArgument`, `supportsParameter` |

### scheduling

Reserva e atendimento por ID.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [ScheduleController](../src/main/java/com/asagitech/management/scheduling/adapters/in/http/ScheduleController.java) | Adaptador de entrada: `ScheduleController` | `Cancel`, `CancellationDecision`, `CancellationRequest`, `Execution`, `Fulfill`, `Reschedule`, `Reserve`, `Start`, `cancel`, `decideCancellation`, `execution`, `fulfill`, `get`, `history`, `list`, `requestCancellation`, `reschedule`, `reserve`, `restore`, `start` |
| [JdbcScheduleRepository](../src/main/java/com/asagitech/management/scheduling/adapters/out/persistence/JdbcScheduleRepository.java) | Adaptador de saída: `JdbcScheduleRepository` | `cancel`, `decideCancellation`, `execution`, `find`, `fulfill`, `history`, `insert`, `list`, `lockForChange`, `matchesChange`, `recordChange`, `request`, `requestCancellation`, `reschedule`, `restore`, `start` |
| [ScheduleChanges](../src/main/java/com/asagitech/management/scheduling/application/ScheduleChanges.java) | Caso de uso, porta ou projeção interna: `ScheduleChanges` | Contrato/tipo ou composição por injeção |
| [ScheduleExecution](../src/main/java/com/asagitech/management/scheduling/application/ScheduleExecution.java) | Caso de uso, porta ou projeção interna: `ScheduleExecution` | Contrato/tipo ou composição por injeção |
| [ScheduleRepository](../src/main/java/com/asagitech/management/scheduling/application/ScheduleRepository.java) | Caso de uso, porta ou projeção interna: `ScheduleRepository` | `toDomain` |
| [ScheduleService](../src/main/java/com/asagitech/management/scheduling/application/ScheduleService.java) | Caso de uso, porta ou projeção interna: `ScheduleService` | `cancel`, `decideCancellation`, `execution`, `fulfill`, `get`, `history`, `list`, `requestCancellation`, `reschedule`, `reserve`, `restore`, `start` |
| [ScheduleConfiguration](../src/main/java/com/asagitech/management/scheduling/configuration/ScheduleConfiguration.java) | Composição Spring de dependências: `ScheduleConfiguration` | Contrato/tipo ou composição por injeção |
| [Reservation](../src/main/java/com/asagitech/management/scheduling/domain/Reservation.java) | Regra de negócio independente de framework: `Reservation` | `cancel`, `decideCancellation`, `fulfill`, `requestCancellation`, `requireVersion`, `reschedule`, `restore`, `start` |

### serviceorders

Ordem, execução, evidências e revisão preservada.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [CompletionController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/CompletionController.java) | Adaptador de entrada: `CompletionController` | `Confirmation`, `SealRequest`, `confirm`, `seal` |
| [EquipmentReadingsController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/EquipmentReadingsController.java) | Adaptador de entrada: `EquipmentReadingsController` | `readings` |
| [EvidenceController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/EvidenceController.java) | Adaptador de entrada: `EvidenceController` | `Remove`, `download`, `remove`, `upload` |
| [InspectionStartController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/InspectionStartController.java) | Adaptador de entrada: `InspectionStartController` | `Start`, `start` |
| [OccurrenceController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/OccurrenceController.java) | Adaptador de entrada: `OccurrenceController` | `list` |
| [OrderController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/OrderController.java) | Adaptador de entrada: `OrderController` | `CancelOrder`, `CreateOrder`, `Execution`, `cancel`, `complete`, `create`, `get`, `history`, `list`, `start` |
| [OrderResponses](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/OrderResponses.java) | Adaptador de entrada: `OrderResponses` | `Checklist`, `Content`, `Event`, `Evidence`, `Finding`, `History`, `Item`, `Nonconformity`, `Preparation`, `PreparationDetails`, `RemovedEvidence`, `Revision` |
| [PreparationController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/PreparationController.java) | Adaptador de entrada: `PreparationController` | `RecordPreparation`, `record` |
| [ReleaseDecisionController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/ReleaseDecisionController.java) | Adaptador de entrada: `ReleaseDecisionController` | `Command`, `decide` |
| [RevisionController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/RevisionController.java) | Adaptador de entrada: `RevisionController` | `CreateRevision`, `Rectify`, `SaveAnswers`, `content`, `create`, `get`, `pending`, `rectify`, `save` |
| [ScheduledOrderCommands](../src/main/java/com/asagitech/management/serviceorders/adapters/in/modules/ScheduledOrderCommands.java) | Adaptador de entrada: `ScheduledOrderCommands` | `isCancelled`, `start` |
| [OrderOperationAdapter](../src/main/java/com/asagitech/management/serviceorders/adapters/in/operations/OrderOperationAdapter.java) | Traduz sete tipos de comando offline para os mesmos casos de uso online | `Answers`, `Cancel`, `Confirm`, `CreateRevision`, `Open`, `Rectify`, `Seal`, `authorizeReplay`, `execute` |
| [JdbcCompletionRepository](../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) | Adaptador de saída: `JdbcCompletionRepository` | `confirm`, `matchesSeal`, `seal` |
| [JdbcDocumentSource](../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcDocumentSource.java) | Adaptador de saída: `JdbcDocumentSource` | `source` |
| [JdbcOccurrenceRepository](../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOccurrenceRepository.java) | Adaptador de saída: `JdbcOccurrenceRepository` | `search` |
| [JdbcOrderRepository](../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderRepository.java) | Adaptador de saída: `JdbcOrderRepository` | `cancel`, `confirmedLatestRevision`, `find`, `history`, `insert`, `lock`, `lockEquipmentWorkFront`, `recordEvent`, `saveExecution`, `search` |
| [JdbcOrderScheduling](../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderScheduling.java) | Adaptador de saída: `JdbcOrderScheduling` | `requireExecuted` |
| [JdbcPreparationRepository](../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcPreparationRepository.java) | Adaptador de saída: `JdbcPreparationRepository` | `append`, `current`, `find`, `latestReadings`, `readingSequence`, `sourceRevision` |
| [JdbcRevisionRepository](../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java) | Adaptador de saída: `JdbcRevisionRepository` | `addEvidence`, `answers`, `content`, `create`, `evidence`, `evidenceExists`, `evidenceRemoval`, `get`, `incrementVersion`, `items`, `lock`, `meterConfiguration`, `rectify`, `removeEvidence`, `saveAnswers` |
| [DocumentSource](../src/main/java/com/asagitech/management/serviceorders/api/DocumentSource.java) | Contrato público entre módulos: `DocumentSource` | Contrato/tipo ou composição por injeção |
| [OrderOperationExecutor](../src/main/java/com/asagitech/management/serviceorders/api/OrderOperationExecutor.java) | Contrato público entre módulos: `OrderOperationExecutor` | Contrato/tipo ou composição por injeção |
| [OrderScheduling](../src/main/java/com/asagitech/management/serviceorders/api/OrderScheduling.java) | Contrato público entre módulos: `OrderScheduling` | Contrato/tipo ou composição por injeção |
| [ScheduledOrders](../src/main/java/com/asagitech/management/serviceorders/api/ScheduledOrders.java) | Contrato público entre módulos: `ScheduledOrders` | Contrato/tipo ou composição por injeção |
| [CompletionRepository](../src/main/java/com/asagitech/management/serviceorders/application/CompletionRepository.java) | Caso de uso, porta ou projeção interna: `CompletionRepository` | Contrato/tipo ou composição por injeção |
| [CompletionService](../src/main/java/com/asagitech/management/serviceorders/application/CompletionService.java) | Caso de uso, porta ou projeção interna: `CompletionService` | `confirm`, `seal` |
| [EvidenceFile](../src/main/java/com/asagitech/management/serviceorders/application/EvidenceFile.java) | Caso de uso, porta ou projeção interna: `EvidenceFile` | `content` |
| [EvidenceService](../src/main/java/com/asagitech/management/serviceorders/application/EvidenceService.java) | Caso de uso, porta ou projeção interna: `EvidenceService` | `RemovalResult`, `download`, `remove`, `upload` |
| [InspectionStartService](../src/main/java/com/asagitech/management/serviceorders/application/InspectionStartService.java) | Caso de uso, porta ou projeção interna: `InspectionStartService` | `Receipt`, `start` |
| [OccurrenceRepository](../src/main/java/com/asagitech/management/serviceorders/application/OccurrenceRepository.java) | Caso de uso, porta ou projeção interna: `OccurrenceRepository` | `hasNext` |
| [OccurrenceSearch](../src/main/java/com/asagitech/management/serviceorders/application/OccurrenceSearch.java) | Caso de uso, porta ou projeção interna: `OccurrenceSearch` | `search` |
| [OrderDetails](../src/main/java/com/asagitech/management/serviceorders/application/OrderDetails.java) | Caso de uso, porta ou projeção interna: `OrderDetails` | `Context`, `toDomain` |
| [OrderPage](../src/main/java/com/asagitech/management/serviceorders/application/OrderPage.java) | Caso de uso, porta ou projeção interna: `OrderPage` | `hasNext` |
| [OrderRepository](../src/main/java/com/asagitech/management/serviceorders/application/OrderRepository.java) | Caso de uso, porta ou projeção interna: `OrderRepository` | Contrato/tipo ou composição por injeção |
| [OrderService](../src/main/java/com/asagitech/management/serviceorders/application/OrderService.java) | Caso de uso, porta ou projeção interna: `OrderService` | `cancel`, `complete`, `create`, `get`, `history`, `search`, `start` |
| [PreparationRepository](../src/main/java/com/asagitech/management/serviceorders/application/PreparationRepository.java) | Caso de uso, porta ou projeção interna: `PreparationRepository` | Contrato/tipo ou composição por injeção |
| [PreparationService](../src/main/java/com/asagitech/management/serviceorders/application/PreparationService.java) | Caso de uso, porta ou projeção interna: `PreparationService` | `Receipt`, `latestReadings`, `record` |
| [ReleaseDecisionService](../src/main/java/com/asagitech/management/serviceorders/application/ReleaseDecisionService.java) | Caso de uso, porta ou projeção interna: `ReleaseDecisionService` | `decide` |
| [RevisionDetails](../src/main/java/com/asagitech/management/serviceorders/application/RevisionDetails.java) | Caso de uso, porta ou projeção interna: `RevisionDetails` | `Response`, `toDomain` |
| [RevisionRepository](../src/main/java/com/asagitech/management/serviceorders/application/RevisionRepository.java) | Caso de uso, porta ou projeção interna: `RevisionRepository` | Contrato/tipo ou composição por injeção |
| [RevisionService](../src/main/java/com/asagitech/management/serviceorders/application/RevisionService.java) | Caso de uso, porta ou projeção interna: `RevisionService` | `content`, `create`, `get`, `pending`, `rectify`, `save` |
| [OrderConfiguration](../src/main/java/com/asagitech/management/serviceorders/configuration/OrderConfiguration.java) | Composição Spring de dependências: `OrderConfiguration` | Contrato/tipo ou composição por injeção |
| [ChecklistCompletion](../src/main/java/com/asagitech/management/serviceorders/domain/ChecklistCompletion.java) | Regra de negócio independente de framework: `ChecklistCompletion` | `Answer`, `Item`, `pending` |
| [Evidence](../src/main/java/com/asagitech/management/serviceorders/domain/Evidence.java) | Regra de negócio independente de framework: `Evidence` | `content`, `hash` |
| [InspectionPreparation](../src/main/java/com/asagitech/management/serviceorders/domain/InspectionPreparation.java) | Regra de negócio independente de framework: `InspectionPreparation` | `requireChronological` |
| [Revision](../src/main/java/com/asagitech/management/serviceorders/domain/Revision.java) | Regra de negócio independente de framework: `Revision` | `Finding`, `Response`, `confirm`, `requireEditable`, `requireRectifiable`, `requireSealable`, `validateAnswers` |
| [ServiceOrder](../src/main/java/com/asagitech/management/serviceorders/domain/ServiceOrder.java) | Regra de negócio independente de framework: `ServiceOrder` | `cancel`, `cancellationReason`, `cancelledAt`, `complete`, `completedAt`, `equipmentId`, `id`, `openedAt`, `responsibleId`, `start`, `startedAt`, `status`, `version`, `workFrontId` |

### synchronization

Comando offline e recibo durável.

| Arquivo | Responsabilidade | Operações públicas |
|---|---|---|
| [SyncController](../src/main/java/com/asagitech/management/synchronization/adapters/in/http/SyncController.java) | Adaptador de entrada: `SyncController` | `Device`, `Operation`, `apply`, `register` |
| [JsonOperationCodec](../src/main/java/com/asagitech/management/synchronization/adapters/out/json/JsonOperationCodec.java) | Adaptador de saída: `JsonOperationCodec` | `failure`, `hash` |
| [JdbcSyncStore](../src/main/java/com/asagitech/management/synchronization/adapters/out/persistence/JdbcSyncStore.java) | Persiste dispositivos e recibos sob lock, sem executar comandos de negócio | `applied`, `find`, `lockOwner`, `register`, `save` |
| [SyncOperations](../src/main/java/com/asagitech/management/synchronization/api/SyncOperations.java) | Contrato público entre módulos: `SyncOperations` | Contrato/tipo ou composição por injeção |
| [OperationCodec](../src/main/java/com/asagitech/management/synchronization/application/OperationCodec.java) | Caso de uso, porta ou projeção interna: `OperationCodec` | Contrato/tipo ou composição por injeção |
| [SyncService](../src/main/java/com/asagitech/management/synchronization/application/SyncService.java) | Coordena dependências, replay autorizado e recibos com savepoints | `apply`, `register` |
| [SyncStore](../src/main/java/com/asagitech/management/synchronization/application/SyncStore.java) | Caso de uso, porta ou projeção interna: `SyncStore` | Contrato/tipo ou composição por injeção |
| [SyncConfiguration](../src/main/java/com/asagitech/management/synchronization/configuration/SyncConfiguration.java) | Composição Spring de dependências: `SyncConfiguration` | Contrato/tipo ou composição por injeção |
| [OfflineOperation](../src/main/java/com/asagitech/management/synchronization/domain/OfflineOperation.java) | Regra de negócio independente de framework: `OfflineOperation` | `requireDependency`, `requireSameContent` |

A inicialização reside em [ManagementApplication](../src/main/java/com/asagitech/management/ManagementApplication.java).

## Recursos e testes

| Arquivo | Função |
|---|---|
| [application-base.properties](../src/main/resources/application-base.properties) | Perfil sem DataSource; funções de negócio desativadas |
| [application.properties](../src/main/resources/application.properties) | Configuração de datasource, Kafka, multipart e nome da aplicação |
| [mvp-directory.sql](../src/main/resources/db/bootstrap/mvp-directory.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V10__preserve_offline_operation_content.sql](../src/main/resources/db/migration/V10__preserve_offline_operation_content.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V11__equipment_lifecycle.sql](../src/main/resources/db/migration/V11__equipment_lifecycle.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V12__create_radar_samples.sql](../src/main/resources/db/migration/V12__create_radar_samples.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V13__add_operational_user_profiles.sql](../src/main/resources/db/migration/V13__add_operational_user_profiles.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V14__persist_equipment_identification.sql](../src/main/resources/db/migration/V14__persist_equipment_identification.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V15__inspection_execution_lifecycle.sql](../src/main/resources/db/migration/V15__inspection_execution_lifecycle.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V16__schedule_changes_and_cancellation_requests.sql](../src/main/resources/db/migration/V16__schedule_changes_and_cancellation_requests.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V17__schedule_execution_context.sql](../src/main/resources/db/migration/V17__schedule_execution_context.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V18__preserve_schedule_history_snapshot.sql](../src/main/resources/db/migration/V18__preserve_schedule_history_snapshot.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V19__link_notifications_to_schedule.sql](../src/main/resources/db/migration/V19__link_notifications_to_schedule.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V1__create_service_order_foundation.sql](../src/main/resources/db/migration/V1__create_service_order_foundation.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V20__preserve_schedule_fulfillment_report.sql](../src/main/resources/db/migration/V20__preserve_schedule_fulfillment_report.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V21__retire_draft_evidence_without_deleting_bytes.sql](../src/main/resources/db/migration/V21__retire_draft_evidence_without_deleting_bytes.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V22__start_inspection_from_schedule.sql](../src/main/resources/db/migration/V22__start_inspection_from_schedule.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V23__preserve_inspection_preparation.sql](../src/main/resources/db/migration/V23__preserve_inspection_preparation.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V24__preserve_checklist_definition_drafts.sql](../src/main/resources/db/migration/V24__preserve_checklist_definition_drafts.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V25__record_checklist_publication_authorship.sql](../src/main/resources/db/migration/V25__record_checklist_publication_authorship.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V26__equipment_optional_year_and_internal_code.sql](../src/main/resources/db/migration/V26__equipment_optional_year_and_internal_code.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V27__equipment_operational_state.sql](../src/main/resources/db/migration/V27__equipment_operational_state.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V28__checklist_item_instruction.sql](../src/main/resources/db/migration/V28__checklist_item_instruction.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V29__authorize_sealed_reading_correction.sql](../src/main/resources/db/migration/V29__authorize_sealed_reading_correction.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V2__create_checklists_and_revisions.sql](../src/main/resources/db/migration/V2__create_checklists_and_revisions.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V30__snapshot_model_meter_policy.sql](../src/main/resources/db/migration/V30__snapshot_model_meter_policy.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V31__preserve_correction_proof.sql](../src/main/resources/db/migration/V31__preserve_correction_proof.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V32__record_equipment_release_decisions.sql](../src/main/resources/db/migration/V32__record_equipment_release_decisions.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V33__link_nonconformity_reinspections.sql](../src/main/resources/db/migration/V33__link_nonconformity_reinspections.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V3__create_notification_inbox.sql](../src/main/resources/db/migration/V3__create_notification_inbox.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V4__create_completion_and_nonconformities.sql](../src/main/resources/db/migration/V4__create_completion_and_nonconformities.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V5__create_offline_operations.sql](../src/main/resources/db/migration/V5__create_offline_operations.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V6__create_immutable_reports.sql](../src/main/resources/db/migration/V6__create_immutable_reports.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V7__strengthen_history_and_rectification.sql](../src/main/resources/db/migration/V7__strengthen_history_and_rectification.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V8__create_service_order_schedule.sql](../src/main/resources/db/migration/V8__create_service_order_schedule.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [V9__preserve_treatment_and_sealing_identity.sql](../src/main/resources/db/migration/V9__preserve_treatment_and_sealing_identity.sql) | Migration incremental; ordem e invariantes descritas no guia de banco |
| [ArchitectureTest](../src/test/java/com/asagitech/management/ArchitectureTest.java) | Teste Surefire de comportamento/arquitetura |
| [ChecklistCatalogIT](../src/test/java/com/asagitech/management/ChecklistCatalogIT.java) | Integração Failsafe com PostgreSQL |
| [InspectionPreparationIT](../src/test/java/com/asagitech/management/InspectionPreparationIT.java) | Integração Failsafe com PostgreSQL |
| [MvpAccessApiIT](../src/test/java/com/asagitech/management/MvpAccessApiIT.java) | Integração Failsafe com PostgreSQL |
| [MvpBrowserE2E](../src/test/java/com/asagitech/management/MvpBrowserE2E.java) | Teste Surefire de comportamento/arquitetura |
| [PostgresMigrationIT](../src/test/java/com/asagitech/management/PostgresMigrationIT.java) | Integração Failsafe com PostgreSQL |
| [SchedulingIntegrationIT](../src/test/java/com/asagitech/management/SchedulingIntegrationIT.java) | Integração Failsafe com PostgreSQL |
| [ServiceOrderApiIT](../src/test/java/com/asagitech/management/ServiceOrderApiIT.java) | Integração Failsafe com PostgreSQL |
| [RadarMetricsTest](../src/test/java/com/asagitech/management/analytics/domain/RadarMetricsTest.java) | Teste Surefire de comportamento/arquitetura |
| [ChecklistVersionTest](../src/test/java/com/asagitech/management/checklists/domain/ChecklistVersionTest.java) | Teste Surefire de comportamento/arquitetura |
| [EquipmentTest](../src/test/java/com/asagitech/management/fleet/domain/EquipmentTest.java) | Teste Surefire de comportamento/arquitetura |
| [NonconformityTest](../src/test/java/com/asagitech/management/nonconformities/domain/NonconformityTest.java) | Teste Surefire de comportamento/arquitetura |
| [CanonicalManifestTest](../src/test/java/com/asagitech/management/platform/CanonicalManifestTest.java) | Teste Surefire de comportamento/arquitetura |
| [HealthHttpTest](../src/test/java/com/asagitech/management/platform/HealthHttpTest.java) | Teste Surefire de comportamento/arquitetura |
| [OpenApiDisabledHttpTest](../src/test/java/com/asagitech/management/platform/OpenApiDisabledHttpTest.java) | Teste Surefire de comportamento/arquitetura |
| [OpenApiHttpTest](../src/test/java/com/asagitech/management/platform/OpenApiHttpTest.java) | Teste Surefire de comportamento/arquitetura |
| [ScheduleServiceTest](../src/test/java/com/asagitech/management/scheduling/application/ScheduleServiceTest.java) | Teste Surefire de comportamento/arquitetura |
| [ReservationTest](../src/test/java/com/asagitech/management/scheduling/domain/ReservationTest.java) | Teste Surefire de comportamento/arquitetura |
| [EvidenceServiceTest](../src/test/java/com/asagitech/management/serviceorders/application/EvidenceServiceTest.java) | Teste Surefire de comportamento/arquitetura |
| [ChecklistCompletionTest](../src/test/java/com/asagitech/management/serviceorders/domain/ChecklistCompletionTest.java) | Teste Surefire de comportamento/arquitetura |
| [InspectionPreparationTest](../src/test/java/com/asagitech/management/serviceorders/domain/InspectionPreparationTest.java) | Teste Surefire de comportamento/arquitetura |
| [RevisionTest](../src/test/java/com/asagitech/management/serviceorders/domain/RevisionTest.java) | Teste Surefire de comportamento/arquitetura |
| [ServiceOrderTest](../src/test/java/com/asagitech/management/serviceorders/domain/ServiceOrderTest.java) | Teste Surefire de comportamento/arquitetura |
| [JsonOperationCodecTest](../src/test/java/com/asagitech/management/synchronization/adapters/out/json/JsonOperationCodecTest.java) | Teste Surefire de comportamento/arquitetura |
| [SyncServiceTest](../src/test/java/com/asagitech/management/synchronization/application/SyncServiceTest.java) | Teste Surefire de comportamento/arquitetura |
| [OfflineOperationTest](../src/test/java/com/asagitech/management/synchronization/domain/OfflineOperationTest.java) | Teste Surefire de comportamento/arquitetura |

## Documentação e ferramentas

| Arquivo | Função |
|---|---|
| [docs/adr/001-explicit-domain-models.md](../docs/adr/001-explicit-domain-models.md) | ADR 001 — Modelos explícitos nos fluxos operacionais |
| [docs/adr/002-business-context-boundaries.md](../docs/adr/002-business-context-boundaries.md) | ADR 002 — Contextos de negócio e contratos operacionais |
| [docs/adr/003-radar-frontend-formulas.md](../docs/adr/003-radar-frontend-formulas.md) | ADR 003 — Contrato do radar e totais mensais declarados |
| [docs/adr/005-mvp-without-authentication.md](../docs/adr/005-mvp-without-authentication.md) | ADR 005 — Integração MVP sem autenticação de backend |
| [docs/adr/006-inspection-preparation.md](../docs/adr/006-inspection-preparation.md) | ADR 006 — Preparação versionada e leituras exatas da inspeção |
| [docs/adr/007-checklist-definition-drafts.md](../docs/adr/007-checklist-definition-drafts.md) | ADR 007 — Rascunho de definição e autoria da publicação |
| [docs/adr/008-prepared-web-execution.md](../docs/adr/008-prepared-web-execution.md) | ADR 008 — Continuidade da execução preparada no navegador |
| [docs/algorithms.md](../docs/algorithms.md) | Algoritmos e indicadores |
| [docs/api-guide.md](../docs/api-guide.md) | Contrato HTTP |
| [docs/architecture-master-guide.md](../docs/architecture-master-guide.md) | Prompt mestre — arquitetura funcional do FLAPA com TDD |
| [docs/architecture.md](../docs/architecture.md) | Arquitetura |
| [docs/business-rules-questionnaire.md](../docs/business-rules-questionnaire.md) | Questionário de regras de negócio — Saga-senai / FLAPA |
| [docs/commit-guide.md](../docs/commit-guide.md) | Convenções de commit |
| [docs/context-map.md](../docs/context-map.md) | Contextos, contratos e propriedade de dados |
| [docs/database/applied-model.dbml](../docs/database/applied-model.dbml) | Modelo aplicado/exportado |
| [docs/database/applied-model.mmd](../docs/database/applied-model.mmd) | Modelo aplicado/exportado |
| [docs/database/entities/README.md](../docs/database/entities/README.md) | Entidades do banco — da tabela ao código |
| [docs/database/entities/answer-evidence.md](../docs/database/entities/answer-evidence.md) | evidencia_resposta — Arquivo de execução |
| [docs/database/entities/checklist-definition-draft.md](../docs/database/entities/checklist-definition-draft.md) | Rascunho de definição e fato de publicação |
| [docs/database/entities/checklist-group.md](../docs/database/entities/checklist-group.md) | grupo_checklist — Parte da versão |
| [docs/database/entities/checklist-item.md](../docs/database/entities/checklist-item.md) | item_checklist — Pergunta e regras de resposta |
| [docs/database/entities/checklist-model.md](../docs/database/entities/checklist-model.md) | modelo_checklist — Identidade do formulário |
| [docs/database/entities/checklist-version.md](../docs/database/entities/checklist-version.md) | versao_checklist — Conteúdo versionado |
| [docs/database/entities/component.md](../docs/database/entities/component.md) | componente — Referência da classificação |
| [docs/database/entities/correction-review.md](../docs/database/entities/correction-review.md) | validacao_correcao — Decisão independente |
| [docs/database/entities/corrective-action.md](../docs/database/entities/corrective-action.md) | acao_corretiva — Intervenção submetida |
| [docs/database/entities/defect-type.md](../docs/database/entities/defect-type.md) | tipo_defeito — Referência do defeito |
| [docs/database/entities/device.md](../docs/database/entities/device.md) | dispositivo — Propriedade do cliente offline |
| [docs/database/entities/equipment-allocation.md](../docs/database/entities/equipment-allocation.md) | lotacao_equipamento — Histórico temporal de vínculo |
| [docs/database/entities/equipment-category.md](../docs/database/entities/equipment-category.md) | categoria_equipamento — Classificação de compatibilidade |
| [docs/database/entities/equipment-history.md](../docs/database/entities/equipment-history.md) | historico_equipamento — Registro auditável |
| [docs/database/entities/equipment-model.md](../docs/database/entities/equipment-model.md) | modelo_equipamento — Referência de modelo físico |
| [docs/database/entities/equipment.md](../docs/database/entities/equipment.md) | equipamento — Entidade com comportamento |
| [docs/database/entities/inbox-event.md](../docs/database/entities/inbox-event.md) | evento_processado — Deduplicação de consumo |
| [docs/database/entities/inspection-preparation.md](../docs/database/entities/inspection-preparation.md) | preparacao_revisao — preparação e leituras declaradas |
| [docs/database/entities/manifest-confirmation.md](../docs/database/entities/manifest-confirmation.md) | confirmacao_manifesto — Concordância autenticada |
| [docs/database/entities/manufacturer.md](../docs/database/entities/manufacturer.md) | fabricante — Referência de frota |
| [docs/database/entities/nonconformity-history.md](../docs/database/entities/nonconformity-history.md) | historico_nao_conformidade — Trilha de tratamento |
| [docs/database/entities/nonconformity-revision-link.md](../docs/database/entities/nonconformity-revision-link.md) | nao_conformidade_revisao — Vínculo histórico |
| [docs/database/entities/nonconformity.md](../docs/database/entities/nonconformity.md) | nao_conformidade — Agregado de tratamento |
| [docs/database/entities/notification.md](../docs/database/entities/notification.md) | notificacao — Entrega interna por destinatário |
| [docs/database/entities/outbox-event.md](../docs/database/entities/outbox-event.md) | evento_saida — Transporte durável |
| [docs/database/entities/radar-sample-cause.md](../docs/database/entities/radar-sample-cause.md) | causa_amostra_radar — Detalhamento do Pareto |
| [docs/database/entities/radar-sample.md](../docs/database/entities/radar-sample.md) | amostra_radar — Fato mensal declarado |
| [docs/database/entities/service-order-answer.md](../docs/database/entities/service-order-answer.md) | resposta_ordem_servico — Filho da revisão |
| [docs/database/entities/service-order-audit.md](../docs/database/entities/service-order-audit.md) | auditoria — Trilha da ordem |
| [docs/database/entities/service-order-report.md](../docs/database/entities/service-order-report.md) | relatorio_ordem_servico — Documento preservado |
| [docs/database/entities/service-order-revision.md](../docs/database/entities/service-order-revision.md) | revisao_ordem_servico — Agregado de conteúdo |
| [docs/database/entities/service-order-schedule.md](../docs/database/entities/service-order-schedule.md) | agendamento_ordem_servico — Reserva por identidade |
| [docs/database/entities/service-order.md](../docs/database/entities/service-order.md) | ordem_servico — Agregado de execução |
| [docs/database/entities/source-map.md](../docs/database/entities/source-map.md) | Mapa de arquivos Java por entidade |
| [docs/database/entities/sync-operation.md](../docs/database/entities/sync-operation.md) | operacao_sincronizacao — Recibo e identidade duráveis |
| [docs/database/entities/treatment-cycle.md](../docs/database/entities/treatment-cycle.md) | ciclo_tratamento — Tentativa de correção |
| [docs/database/entities/user-work-front.md](../docs/database/entities/user-work-front.md) | usuario_frente — Associação de autorização |
| [docs/database/entities/user.md](../docs/database/entities/user.md) | usuario — Identidade local |
| [docs/database/entities/work-front.md](../docs/database/entities/work-front.md) | frente_trabalho — Escopo organizacional |
| [docs/database/target-model.dbml](../docs/database/target-model.dbml) | Modelo alvo expandido |
| [docs/database/target-model.mmd](../docs/database/target-model.mmd) | Modelo alvo expandido |
| [docs/database-guide.md](../docs/database-guide.md) | Banco, 3FN e migração |
| [docs/diagrams/architecture.mmd](../docs/diagrams/architecture.mmd) | Diagrama de arquitetura/fluxo |
| [docs/diagrams/offline-sequence.mmd](../docs/diagrams/offline-sequence.mmd) | Diagrama de arquitetura/fluxo |
| [docs/diagrams/workflow.mmd](../docs/diagrams/workflow.mmd) | Diagrama de arquitetura/fluxo |
| [docs/domain-modeling.md](../docs/domain-modeling.md) | Modelos e casos de uso |
| [docs/equipment-inspection-checklist-prompt.md](../docs/equipment-inspection-checklist-prompt.md) | Prompt de execução — equipamento, inspeção e checklist |
| [docs/features.md](../docs/features.md) | Features do MVP |
| [docs/guia-mestre-apresentacao-backend.md](../docs/guia-mestre-apresentacao-backend.md) | Guia mestre — entender e apresentar o backend do Saga-senai |
| [docs/implementation-prompt.md](../docs/implementation-prompt.md) | Superprompt — backend FLAPA em Spring Boot |
| [docs/learning/01-java-and-spring.md](../docs/learning/01-java-and-spring.md) | 01 — Java e Spring na prática do FLAPA |
| [docs/learning/02-domain-and-architecture.md](../docs/learning/02-domain-and-architecture.md) | 02 — Entendendo domínio, DDD e arquitetura |
| [docs/learning/03-codebase-map.md](../docs/learning/03-codebase-map.md) | 03 — Mapa da codebase e caminho de execução |
| [docs/learning/04-reading-checklist-files.md](../docs/learning/04-reading-checklist-files.md) | 04 — Checklist: explicar o código arquivo por arquivo |
| [docs/learning/05-reading-radar-files.md](../docs/learning/05-reading-radar-files.md) | 05 — Radar: explicar tipos, serviço, SQL e fórmulas |
| [docs/learning/README.md](../docs/learning/README.md) | Aprendendo o FLAPA |
| [docs/mvp-consolidation/business-rules-presentation.md](../docs/mvp-consolidation/business-rules-presentation.md) | Saga-senai — apresentação das regras de negócio |
| [docs/mvp-consolidation/database-infrastructure-deployment.md](../docs/mvp-consolidation/database-infrastructure-deployment.md) | Saga-senai — especificação técnica de banco, infraestrutura e deploy |
| [docs/mvp-consolidation/product-scope-adaptations.md](../docs/mvp-consolidation/product-scope-adaptations.md) | Saga-senai — novo escopo funcional e adaptações |
| [docs/mvp-integration-superprompt.md](../docs/mvp-integration-superprompt.md) | Superprompt — consolidar e entregar a integração MVP do FLAPA |
| [docs/offline-guide.md](../docs/offline-guide.md) | APK e sincronização offline |
| [docs/operations.md](../docs/operations.md) | Execução, testes e operação |
| [docs/study-diagrams/01-system-architecture.png](../docs/study-diagrams/01-system-architecture.png) | Ferramenta local de regeneração |
| [docs/study-diagrams/02-inspection-to-document.png](../docs/study-diagrams/02-inspection-to-document.png) | Ferramenta local de regeneração |
| [docs/study-diagrams/03-nonconformity-cycle.png](../docs/study-diagrams/03-nonconformity-cycle.png) | Ferramenta local de regeneração |
| [docs/study-diagrams/04-notifications-outbox-kafka.png](../docs/study-diagrams/04-notifications-outbox-kafka.png) | Ferramenta local de regeneração |
| [docs/study-diagrams/README.md](../docs/study-diagrams/README.md) | FLAPA — esquemas para estudo |
| [docs/swagger-guide.md](../docs/swagger-guide.md) | Swagger e OpenAPI |
| [docs/validation.md](../docs/validation.md) | Validação observada |
| [specs/005-mvp-full-integration/audit.md](../specs/005-mvp-full-integration/audit.md) | Auditoria transversal da codebase |
| [specs/005-mvp-full-integration/contracts.md](../specs/005-mvp-full-integration/contracts.md) | Matriz de integração e contratos |
| [specs/005-mvp-full-integration/control-inventory.md](../specs/005-mvp-full-integration/control-inventory.md) | Inventário dos controles e fronteiras alcançáveis |
| [specs/005-mvp-full-integration/e5-acceptance.md](../specs/005-mvp-full-integration/e5-acceptance.md) | Aceite da E5 — execução e continuidade preparada |
| [specs/005-mvp-full-integration/e6-acceptance.md](../specs/005-mvp-full-integration/e6-acceptance.md) | Aceite da E6 — correção, reinspeção e liberação |
| [specs/005-mvp-full-integration/integration-report.md](../specs/005-mvp-full-integration/integration-report.md) | Relatório da integração — Feature 005 |
| [specs/005-mvp-full-integration/plan.md](../specs/005-mvp-full-integration/plan.md) | Plano técnico — Feature 005 |
| [specs/005-mvp-full-integration/progress.md](../specs/005-mvp-full-integration/progress.md) | Progresso de implementação — Feature 005 |
| [specs/005-mvp-full-integration/runbook.md](../specs/005-mvp-full-integration/runbook.md) | Execução da integração em desenvolvimento |
| [specs/005-mvp-full-integration/screen-coverage.md](../specs/005-mvp-full-integration/screen-coverage.md) | Cobertura das telas — inventário em execução |
| [specs/005-mvp-full-integration/spec.md](../specs/005-mvp-full-integration/spec.md) | Feature 005 — Integração funcional completa do MVP web |
| [specs/005-mvp-full-integration/state-model.md](../specs/005-mvp-full-integration/state-model.md) | Estados e proveniência operacional |
| [specs/005-mvp-full-integration/task-mapping.md](../specs/005-mvp-full-integration/task-mapping.md) | Rastreabilidade da Feature 005 |
| [specs/005-mvp-full-integration/tasks-detailed.md](../specs/005-mvp-full-integration/tasks-detailed.md) | Tarefas verificáveis — integração completa do MVP |
| [specs/005-mvp-full-integration/tasks.md](../specs/005-mvp-full-integration/tasks.md) | Entregas MVP — integração FLAPA |
| [specs/architecture-organization/plan.md](../specs/architecture-organization/plan.md) | Plano de execução |
| [specs/architecture-organization/spec.md](../specs/architecture-organization/spec.md) | Aceites da reorganização |
| [specs/architecture-organization/tasks.md](../specs/architecture-organization/tasks.md) | Evidências da reorganização arquitetural |
| [specs/domain-modeling/plan.md](../specs/domain-modeling/plan.md) | Plano |
| [specs/domain-modeling/spec.md](../specs/domain-modeling/spec.md) | Modelagem explícita do domínio |
| [specs/domain-modeling/tasks.md](../specs/domain-modeling/tasks.md) | Trabalho verificável |
| [specs/equipment/plan.md](../specs/equipment/plan.md) | Desenho |
| [specs/equipment/spec.md](../specs/equipment/spec.md) | Fluxo completo de equipamentos no backend |
| [specs/equipment/tasks.md](../specs/equipment/tasks.md) | Tarefas |
| [specs/frontend-cleanup/plan.md](../specs/frontend-cleanup/plan.md) | Plano de implementação |
| [specs/frontend-cleanup/spec.md](../specs/frontend-cleanup/spec.md) | Frontend na branch feature-003 |
| [specs/frontend-cleanup/tasks.md](../specs/frontend-cleanup/tasks.md) | Evidências de execução |
| [specs/frontend-integration/plan.md](../specs/frontend-integration/plan.md) | Contratos para integração frontend |
| [specs/frontend-integration/spec.md](../specs/frontend-integration/spec.md) | Consultas e erros para frontend |
| [specs/frontend-integration/tasks.md](../specs/frontend-integration/tasks.md) | Trabalho verificável |
| [specs/frontend-refactoring/browser-interactions.json](../specs/frontend-refactoring/browser-interactions.json) | Ferramenta local de regeneração |
| [specs/frontend-refactoring/contracts.md](../specs/frontend-refactoring/contracts.md) | Contratos literais conferidos após a migração |
| [specs/frontend-refactoring/css-owners.json](../specs/frontend-refactoring/css-owners.json) | Ferramenta local de regeneração |
| [specs/frontend-refactoring/final-report.md](../specs/frontend-refactoring/final-report.md) | Encerramento da refatoração — 11/12/2026 |
| [specs/frontend-refactoring/inventory.md](../specs/frontend-refactoring/inventory.md) | Inventário anterior à refatoração |
| [specs/frontend-refactoring/metrics-audit.md](../specs/frontend-refactoring/metrics-audit.md) | Revisão de indicadores e fontes — 11/12/2026 |
| [specs/frontend-refactoring/plan.md](../specs/frontend-refactoring/plan.md) | Plano de execução da refatoração |
| [specs/frontend-refactoring/progress.md](../specs/frontend-refactoring/progress.md) | Registro histórico do estado parcial de 10/12/2026 |
| [specs/frontend-refactoring/spec.md](../specs/frontend-refactoring/spec.md) | Refatoração estrutural do frontend FLAPA |
| [specs/frontend-refactoring/tasks.md](../specs/frontend-refactoring/tasks.md) | Tarefas da refatoração completa do frontend |
| [specs/frontend-refactoring/visual-report.json](../specs/frontend-refactoring/visual-report.json) | Ferramenta local de regeneração |
| [specs/radar/plan.md](../specs/radar/plan.md) | Plano |
| [specs/radar/spec.md](../specs/radar/spec.md) | Radar central de métricas |
| [specs/radar/tasks.md](../specs/radar/tasks.md) | Tarefas |
| [specs/service-orders/plan.md](../specs/service-orders/plan.md) | Plano aplicado |
| [specs/service-orders/spec.md](../specs/service-orders/spec.md) | Fluxo operacional de ordens de serviço |
| [specs/service-orders/tasks.md](../specs/service-orders/tasks.md) | Trabalho e evidência |
| [specs/swagger/spec.md](../specs/swagger/spec.md) | Documentação interativa do contrato HTTP |
| [scripts/generate_database_diagram.py](../scripts/generate_database_diagram.py) | Ferramenta local de regeneração |
| [scripts/generate_project_guide.py](../scripts/generate_project_guide.py) | Ferramenta local de regeneração |

Regenerar: `python scripts/generate_project_guide.py`. Novas classes precisam de responsabilidade real, contrato quando necessário e testes de comportamento; não criar camadas vazias para preencher uma árvore.
