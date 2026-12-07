# Trabalho verificável

- [x] Inspecionar arquitetura, schema e contratos; criar feature-001-domain-modeling.
- [x] Extrair modelos e integrar consumidores reais.
- [x] Testar regras puras e casos de uso afetados.
- [x] Executar verify e registrar resultados reais.
- [x] Atualizar inventário e decisões de modelagem.

## Entrega e arquivos

Branch: `feature-001-domain-modeling`. Alterações locais, sem commit ou push automático.

| Área | Arquivos novos | Arquivos alterados/substituídos |
|---|---|---|
| serviceorders | `domain/Revision`, `domain/Evidence`, `RevisionTest`, `EvidenceServiceTest` | `ServiceOrder`, `ServiceOrderTest`, `OrderDetails`, `RevisionDetails`, `EvidenceFile`, serviços Order/Revision/Completion/Evidence, `CompletionRepository`, adaptadores JdbcRevision/JdbcCompletion, controllers Completion/Evidence |
| catalog | `domain/ChecklistVersion`, `ChecklistVersionTest` | `JdbcCatalogCommands` |
| nonconformities | `domain/Nonconformity`, `domain/TreatmentCycle`, `api/NonconformityRegistration`, `JdbcNonconformityRegistration`, `NonconformityTest` | `TreatmentService`, `TreatmentRepository`, `JdbcTreatmentRepository` |
| scheduling | `domain/Reservation`, `ReservationTest`, `ScheduleServiceTest` | `ScheduleRepository`, `ScheduleService`, `JdbcScheduleRepository`, `ScheduleController` |
| synchronization | `domain/OfflineOperation`, `application/SyncService`, `SyncStore`, `OperationCodec`, `JdbcSyncStore`, `JsonOperationCodec`, `SyncConfiguration` e testes OfflineOperation/SyncService/JsonOperationCodec | `JdbcSyncOperations` substituído por aplicação e adaptadores separados |
| banco e integração | `V10__preserve_offline_operation_content.sql` | `ArchitectureTest`, `ServiceOrderApiIT`, `PostgresMigrationIT`, DBML/Mermaid aplicado |
| documentação | `docs/domain-modeling.md`, ADR 001 e spec/plan/tasks desta tarefa | arquitetura, inventário, guia de banco, API, offline e gerador do inventário |

Os caminhos completos e operações públicas estão em [project-structure](../../docs/project-structure.md). Responsabilidades, invariantes, consumidores, tabelas e fatos estão no [mapa de domínio](../../docs/domain-modeling.md).

## Evidência observada em 07/12/2026

- `mvnw.cmd -version`: Maven 3.10.2, Java 25.0.5.0.3.
- Baseline: 19 testes rápidos passaram antes da produção ser alterada.
- Regressões vermelhas confirmadas: imagem inválida contornava o controller; bytes podiam ser alterados pelo chamador; reenvio de cancelamento de reserva falhava com conflito; selagem repetida retornava 409; SQL direto sobrescrevia recibo existente.
- Execução final de `.\mvnw.cmd -q verify`: código de saída 0, **55 testes**, zero falhas, erros ou pulos (42 Surefire e 13 Failsafe).
- PostgreSQL real 14.25 temporário via Embedded Postgres: migrations V1–V10, upgrade V9 com recibo legado, trigger de imutabilidade, dependência inválida, rollback da abertura de NC e disputa de reservas.
- Kafka embarcado: transporte e replay idempotente existentes passaram. Mensagens de limpeza do Kafka no Windows constam no log; não foram convertidas em testes pulados e não causaram falha da suíte.
- Testes de aplicação demonstram replay autorizado, rejeição durável de conflito e ausência de ACK em falha técnica. O teste HTTP preserva payload, resultado e unicidade após ACK perdido.
- O ciclo antigo é rejeitado com a versão atual da NC; não depende somente de conflito por versão antiga.
- `git diff --check` passou. DBML versionado igual ao exportado do PostgreSQL após Flyway; diagrama e inventário regenerados.
- Não foram alteradas migrations V1–V9, dependências ou versões do build.

## Contratos e limitações

JSON e UUIDs existentes foram preservados. OpenAPI documenta replay de selagem e cancelamento de reserva. A publicação detecta duplicidade de conteúdo antes do banco como `422 INVALID_REQUEST`; constraints concorrentes continuam `409 INTEGRITY_CONFLICT`. Hash offline v1 tem vetor fixo de compatibilidade. Eventos mantêm seus tipos existentes; a NC agora possui seu contrato público de escrita dentro da transação de selagem.

A V10 precisa ser aplicada antes de executar o novo adaptador de sync. Novos recibos preservam conteúdo e são imutáveis; recibos legados mantêm conteúdo/dependência em NULL, sem backfill inventado. Retenção futura precisará considerar a proteção de exclusão.

Esta entrega modela os fluxos HTTP/sync atuais. Editor incremental de ações, início de intervenção separado da submissão, fotos de correção e APK não foram adicionados; continuam como extensões explicitadas no mapa de domínio e no escopo de produto existente. Não apresentar a refatoração como implementação dessas capacidades.
