# Modelos e casos de uso

Código organizado por capacidade. O domínio usa Java puro e contratos de erro em `platform.api`. Autorização contextual pertence à aplicação, pois depende do usuário ativo e da frente autorizada no recebimento. Constraints e locks continuam necessários para invariantes entre agregados e transações concorrentes.

Proprietários: Equipment/EquipmentService/EquipmentRepository estão em `fleet`; ChecklistVersion/ChecklistService/ChecklistRepository em `checklists`; identidade/frente em `access`; classificações em `nonconformities`. Não há módulo de negócio catalog. Os consumidores operacionais, escritores SQL e leituras transversais deliberadas estão no [mapa de contextos](context-map.md). Nomes de modelos e contratos HTTP permanecem compatíveis.

| Modelo | Propriedade, responsabilidade e invariantes | Comandos e consumidor | Persistência e fatos |
|---|---|---|---|
| `ServiceOrder` | Ordem; identidade, frente histórica, estado e versão reconstituídos; cancelamento com motivo/instante válido | `OrderService.create/cancel`; `OrderDetails.toDomain` reconstitui | `JdbcOrderRepository`, `ordem_servico`; auditoria e `ServiceOrderOpened/Cancelled` |
| `Revision` | Revisão; edição apenas em rascunho/versão corrente, validação integral de respostas e classificações, confirmação do hash e retificação da última selada | `RevisionService.save`, `CompletionService.seal/confirm`, `EvidenceService.upload`, retificação JDBC sob lock | `JdbcRevisionRepository` e `JdbcCompletionRepository`; `revisao_ordem_servico`, respostas, vínculos; `REVISION_SEALED` |
| `ChecklistCompletion` | Política de completude da revisão; NA, observação e evidência obrigatória | `RevisionService.pending`; regras de itens usadas na validação de lote | Itens publicados e respostas; não possui tabela ou evento próprio |
| `ChecklistVersion` | Versão proprietária dos grupos/itens; código único até 40 caracteres, estrutura válida, fingerprint canônico e conteúdo publicado imutável | `ChecklistService.publish` autoriza usuário ativo e valida tudo antes de persistir | `ChecklistRepository.store` em JdbcChecklistRepository; nova versão arquiva anterior; replay não repete escrita |
| `Equipment` | Identidade, frota normalizada, modelo, frente corrente, ativo e versão; baixa exige motivo e transferência preserva histórico | `EquipmentService.create/get/edit/transfer/deactivate/history/audit`; referências paginadas | `EquipmentRepository`/`JdbcEquipmentRepository`; equipamento, lotação e historico_equipamento na mesma transação |
| `Evidence` | Conteúdo de um único alvo revisão/item, tamanho e hash calculado; bytes com cópia defensiva | `EvidenceService.upload/download`; decodificação PNG/JPEG no caso de uso | `JdbcRevisionRepository`, `evidencia_resposta`; incrementa versão da revisão |
| `Nonconformity` | NC; versão, executor atribuído, prazo e transições de submissão/decisão | `TreatmentService.assign/submit/review` | `JdbcTreatmentRepository`; `nao_conformidade`, histórico/outbox `NONCONFORMITY_*` |
| `TreatmentCycle` | Tentativa identificada; propriedade da NC, submissão, encerramento e executores imutáveis para revisão independente | `Nonconformity.review`, carregado pelo repositório de tratamento | `ciclo_tratamento`, `acao_corretiva`, `validacao_correcao`; decisão preservada |
| `OfflineOperation` | Envelope recebido imutável, identidade do conteúdo e dependência aplicada | `SyncService.apply`, `OperationCodec` preserva bytes de hash do v1 | `SyncStore`/`JdbcSyncStore`, `operacao_sincronizacao`; recibo terminal, sem evento próprio |
| `Reservation` | Reserva; intervalo válido, versão e transições de atendimento/cancelamento | `ScheduleService.reserve/fulfill/cancel` | `JdbcScheduleRepository`, `agendamento_ordem_servico`; vínculo com ordem pelo ID da reserva |

`Revision` é uma visão de consistência do estado carregado sob lock: não carrega blobs ou toda a árvore da ordem. Comandos validam antes de persistir. `Nonconformity` devolve o próximo estado para o repositório gravar dentro da mesma transação. Reservas entre equipamentos e revisões entre ordens são independentes.

Confirmação e retificação não criam estados `CONFIRMED` ou `RECTIFIED` na revisão anterior. Confirmação é um registro por signatário/hash, e retificação é uma nova revisão com origem/motivo. Isso mantém PDF e conteúdo anteriores recuperáveis. Relatório e notificações preservam suas portas/projeções existentes: não receberam agregados sem comportamento novo.

## Reenvio e contratos

- Selagem repetida retorna a revisão selada quando versão central é versão-base + 1, autor e conjunto completo de classificações coincidem. Conteúdo diferente continua em conflito.
- Cancelamento de reserva repetido retorna o cancelamento quando versão-base + 1 e motivo normalizado coincidem; autorização é revalidada antes do replay.
- Evidência é verificada também fora de HTTP; MIME deriva dos bytes decodificados. DTO e domínio fazem cópias defensivas.
- Publicação valida estrutura e duplicidade antes do SQL. Duplicidade detectada pelo modelo resulta em `422 INVALID_REQUEST`; conflitos concorrentes/constraints continuam `409 INTEGRITY_CONFLICT`.
- Sync mantém versões-base e agregado no payload dos tipos de comando já publicados. Não introduz novo envelope incompatível nem inventa estado Android no backend.

## Testes

Testes puros: `ServiceOrderTest`, `RevisionTest`, `ChecklistCompletionTest`, `ChecklistVersionTest`, `NonconformityTest`, `ReservationTest`, `OfflineOperationTest`. Testes de aplicação: `EvidenceServiceTest`, `ScheduleServiceTest`, `SyncServiceTest`. Vetor de compatibilidade: `JsonOperationCodecTest`. Integração: `ServiceOrderApiIT` e `PostgresMigrationIT`; arquitetura: `ArchitectureTest`.

O PostgreSQL real é iniciado por Embedded Postgres e o Kafka por EmbeddedKafka, conforme infraestrutura existente. Não foi adicionada biblioteca de containers apenas para trocar a forma de iniciar os mesmos motores.

## Limites do contrato atual

Submissão registra uma intervenção completa e congela suas ações; a tentativa seguinte é criada na nova submissão após reprovação. Não há editor incremental de intervenção nem upload de fotos de correção nos endpoints atuais. Esses recursos do alvo expandido exigem evolução própria de contrato e schema. O APK e a fila Room permanecem em outro projeto; o servidor não comprova reinício de um processo Android. Reservas usam intervalos por equipamento; não foi inventada exclusão por data inteira.
