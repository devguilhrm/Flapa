# Evidências da reorganização arquitetural

Branch: `feature-002-architecture-organization`, renomeada de `feature-001-architecture-organization` por orientação do usuário para manter numeração sequencial. Execução em 07/12/2026. README e guia mestre já estavam alterados na abertura da tarefa e foram preservados. A reorganização não mudou dependências/schema; os commits e pushes foram realizados posteriormente por solicitação do usuário.

## Ciclo observado

- Baseline: Maven verify executado com saída 0 antes da produção ser alterada. A contagem histórica de outra entrega não foi usada como evidência deste baseline.
- RED arquitetural: `ArchitectureTest` teve duas falhas reais — classes de negócios ainda em catalog e ausência de fleet/checklists. Depois da separação e migração de consumidores, todas as regras passaram.
- RED de autorização: `inactiveUserCannotWriteClassificationCatalog` recebeu 200 em vez de 403. Correção: validar AccessPolicy.actor na borda de classificação antes da escrita. GREEN confirmado por integração.
- RED de entrada: `EquipmentTest.rejectsMissingIdentityAsInvalidInput` observou NullPointerException em vez da recusa de entrada inválida. O domínio agora valida identidade/modelo/frente e a API comprova 422 sem escrita parcial.
- RED de reconstituição: `RevisionTest.rejectsSealedRevisionWithoutPreservedHash` e `ServiceOrderTest.refusesInconsistentStoredCancellation` não recebiam a recusa esperada. Construtores agora impedem estado/hash/cancelamento inconsistentes; GREEN confirmado.
- Movimentações e extrações de contratos preservaram cobertura funcional antes/depois; não se alegou novo RED de negócio para simples renomeação. Erros intermediários de compilação/composição e artefato incremental foram corrigidos e não contaram como RED de comportamento. A recompilação limpa confirmou novamente a regressão de autorização.

## Matriz de requisitos e testes executados

Os métodos HTTP abaixo pertencem a `ServiceOrderApiIT`, salvo indicação diferente. Cada teste citado foi executado na suíte final. Casos de domínio complementam as negativas de regra sem substituir a execução dos fluxos HTTP.

| ID | Cenário/teste | Evidência anterior | Resultado final | Estado |
|---|---|---|---|---|
| FRO-01 | equipmentCreationValidatesFleetAndFrontWithoutPartialAllocation; equipmentDetailRequiresCurrentFront; EquipmentTest | Caracterização do cadastro/detalhe e RED de modelo ausente | Entrada inválida/duplicada/outra frente recusada; cadastro normalizado persiste sem dados parciais; domínio protege identidade | concluído |
| FRO-02 | editsEquipmentAtomicallyAndReplaysTheSameVersion; concurrentEquipmentEditsCannotOverwriteEachOther | Cobertura existente preservada | Replay, rollback e versão antiga corretos; disputa tem um vencedor e uma auditoria | concluído |
| FRO-03 | transfersEquipmentWithoutRewritingInspectionAndDeactivatesIt | Caracterização HTTP preservada | Transferência exige as duas frentes, mantém lotações e frente histórica da ordem; V7 preserva integridade dos intervalos | concluído |
| FRO-04 | transfersEquipmentWithoutRewritingInspectionAndDeactivatesIt; EquipmentTest | Cobertura existente preservada | Baixa impede nova ordem e mantém histórico; domínio recusa alterações em ativo baixado; reserva usa o mesmo lockActive de Frota | concluído |
| CHK-01 | ChecklistVersionTest; publishesNextChecklistVersionAndReplaysIdenticalPublication | Regras e cobertura existentes preservadas | Estrutura, código repetido/limite e conteúdo publicado protegidos antes do SQL | concluído |
| CHK-02 | publishesNextChecklistVersionAndReplaysIdenticalPublication | Caracterização ampliada antes do fechamento | Versão anterior arquivada; escrita direta de item publicada recusada; revisão antiga mantém perguntas | concluído |
| CHK-03 | publishesNextChecklistVersionAndReplaysIdenticalPublication; savesRevisionAnswersAndRejectsWrongChecklistItem | Cobertura preservada/ampliada | Replay idêntico recupera publicação; outro corpo conflita; elegibilidade e regras vêm do proprietário | concluído |
| EXE-01 | persistsOrderAndDeduplicatesRepeatedCreation; savesRevisionAnswersAndRejectsWrongChecklistItem; PostgresMigrationIT | Baseline funcional | Ordem/evento únicos, revisão inicial vinculada e índice de rascunho preservados | concluído |
| EXE-02 | savesRevisionAnswersAndRejectsWrongChecklistItem; RevisionTest; ChecklistCompletionTest | Cobertura existente preservada | Item de outra versão, lote misto, versão antiga e NA inválido recusados; lote inválido preserva resposta anterior | concluído |
| EXE-03 | requiresAnotherVerifierAndPreservesRejectedCycles; EvidenceServiceTest | Caracterização ampliada | Foto PNG recuperada byte a byte; replay não duplica; outra frente não baixa; bytes defensivos e imagem inválida protegidos | concluído |
| EXE-04 | requiresAnotherVerifierAndPreservesRejectedCycles; RevisionTest | Cobertura existente e novas asserções de outbox | Classificação inválida desfaz NC/histórico e mantém revisão DRAFT e somente evento original; selagem completa confirma junto | concluído |
| EXE-05 | savesRevisionAnswersAndRejectsWrongChecklistItem; RevisionTest | Caracterização ampliada e RED de estado/hash | Confirmação/PDF pelo contrato real; PDF e hash antigos idênticos após retificação; domínio recusa hash incorreto e estado inconsistente | concluído |
| NC-01 | requiresAnotherVerifierAndPreservesRejectedCycles; NonconformityTest | Cobertura existente preservada | Verificador independente, reprovação/novo ciclo e ciclo antigo com versão atual protegidos | concluído |
| SYN-01 | syncReturnsDurableReceiptAfterLostAcknowledgement; syncPersistsRejectionAndRefusesDependencyThatWasNotApplied; OfflineOperationTest | Caracterização preservada/ampliada | Perda de ACK, unicidade, corpo diferente e dependência não aplicada verificados | concluído |
| SYN-02 | SyncServiceTest; syncPersistsRejectionAndRefusesDependencyThatWasNotApplied; PostgresMigrationIT | Cobertura existente e nova integração de rejeição | Replay revalida acesso; falha técnica não confirma; rejeição durável preserva comando/resultado; recibo é imutável | concluído |
| NOT-01 | kafkaDeliversOnceWhenTheSameEventIsReplayed; failedBrokerDeliveryPreservesDurableOutboxForRetry | Caracterização ampliada | Transporte/replay Kafka real e falha simulada na fronteira de envio com backlog PostgreSQL durável | concluído |
| AGE-01 | concurrentReservationsRejectOverlapAndKeepSeparateIdentities; savesRevisionAnswersAndRejectsWrongChecklistItem; ScheduleServiceTest | Cobertura existente preservada | Intervalos concorrentes, IDs distintos, atendimento e replay de cancelamento protegidos | concluído |
| ANA-01 | emptyDashboardDoesNotInventRatiosOrReliability; requiresAnotherVerifierAndPreservesRejectedCycles; deniesAccessFromAnotherWorkFront | Cobertura existente preservada | Base vazia explícita e contagens operacionais sem duplicação por revisão; autorização central preservada | concluído |
| ARQ-01 | domainRemainsIndependentOfFrameworksAndAdapters | Regra existente ampliada | Domínio independente de frameworks/SQL/aplicação/adaptadores | concluído |
| ARQ-02 | applicationDoesNotDependOnFrameworksOrAdapters | Regra ampliada antes do fechamento | Aplicação sem dependências técnicas/adaptadores/configuração | concluído |
| ARQ-03/04 | modulesUseOnlyPublicContracts; businessContextsExistAndPublicApisDoNotExposeInternals | RED inicial de fronteiras | Sem import de internals; APIs entre contextos só têm tipos estáveis; portas internas ficam em application | concluído |
| ARQ-05/06 | modulesHaveNoDependencyCycles; modulesUseOnlyPublicContracts; catalogDoesNotOwnSeveralBusinessContexts | RED inicial e descoberta dos módulos | Grafo sem ciclos; módulos descobertos conferidos com os esperados; catalog não existe como código produtivo | concluído |
| ARQ-07 | Auditoria DML de src/main/java e inventário das 34 tabelas em context-map; integrações | Escritores e leituras misturados em catalog | Escritas nos proprietários; append EventOutbox consolidado; leituras transversais estáveis documentadas | concluído |

## Portões G1–G8

| Portão | Resultado e evidência |
|---|---|
| G1 — Escopo | aprovado: IDs funcionais/arquiteturais rastreados acima; capacidades futuras excluídas permanecem fora do backend |
| G2 — TDD | aprovado: RED/GREEN de fronteiras, autorização, entrada e reconstituição observados; demais alterações caracterizadas pela cobertura existente |
| G3 — Funcionalidade | aprovado: 20 integrações HTTP/Kafka mais duas integrações PostgreSQL executadas, com testes puros/aplicação complementares |
| G4 — Arquitetura | aprovado: seis testes arquiteturais; catalog removido; APIs e propriedade/leituras SQL descritas no context-map |
| G5 — Integridade | aprovado: rollback, replay, concorrência e preservação documental comprovados; transação de selagem e savepoints mantidos |
| G6 — Verificação | aprovado: execução final de Maven verify com código 0, 72 testes, zero falhas, erros ou pulos |
| G7 — Simplicidade | aprovado: sem dependência/migration nova; contratos com consumidores reais; portas internas em application; transação JDBC redundante de publicação removida |
| G8 — Handoff | aprovado: arquitetura, context-map, ADR 002, mapa de domínio, guia HTTP, README e inventário/gerador atualizados |

## Verificação final e compatibilidade

`.\mvnw.cmd -q verify` executado com Java 25, PostgreSQL real temporário e Kafka embarcado: **72 testes (50 Surefire e 22 Failsafe)**, sem falhas/erros/pulos. `git diff --check` passou. O DBML versionado corresponde ao exportado após Flyway. Não houve mudança em pom.xml, migrations, schema, UUIDs, tipos de operação offline ou vetores de hash v1. A suíte preserva as rotas/OpenAPI existentes. Logs de limpeza Kafka no Windows não foram confundidos com falha da suíte.

Mapa de contextos, contratos, locks e escritores: [context-map](../../docs/context-map.md). Arquivos e operações reais: [project-structure](../../docs/project-structure.md). Decisão: [ADR 002](../../docs/adr/002-business-context-boundaries.md).

O bootstrap administrativo de identidade/frente mantém o contrato externo JWT/catalog:write existente, sem exigir identidade local previamente provisionada; essa exceção não permite acesso aos fluxos operacionais. Leituras SQL transversais deliberadas são enumeradas no context-map, não ocultadas como independência física de banco. Não há bloqueio ou requisito obrigatório pendente nesta execução.
