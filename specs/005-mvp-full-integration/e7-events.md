# E7 — fatos, audiência e navegação

Inventário da retomada em 27/12/2026. Esta tabela descreve o contrato implementado; gate e evidências por ID em [e7-acceptance.md](e7-acceptance.md). Audiências usam UUIDs no evento e são congeladas na transação do proprietário. Consumo revalida usuário ativo e vínculo à frente; consultas e leitura revalidam o escopo atual. Mudanças posteriores de nome ou de lotação não reconstroem o fato.

| Fato | Proprietário / agregado | Destinatários | Origem e navegação | Estado |
| --- | --- | --- | --- | --- |
| ServiceOrderOpened | Execução / OS | Ator da abertura | orderId → execução | Implementado no checkpoint |
| ServiceOrderStarted | Execução / OS | Gestores da frente histórica da OS | orderId → execução | Implementado no checkpoint |
| ServiceOrderCompleted | Execução / OS | Gestores da frente histórica da OS | orderId/revisionId; nonconformityId e severidade quando houver NC | Implementado no checkpoint |
| ServiceOrderCancelled | Execução / OS | Responsável operacional, quando atribuído | orderId → execução | Implementado no checkpoint; audiência vazia quando não atribuído |
| NONCONFORMITY_OPENED | Tratamento / NC | Gestores da frente de origem | nonconformityId/revisionId → detalhe NC | Implementado no checkpoint, junto à selagem |
| NONCONFORMITY_ASSIGNED | Tratamento / NC | Responsável atribuído | nonconformityId → detalhe NC | Implementado no checkpoint |
| NONCONFORMITY_SUBMITTED | Tratamento / NC | Gestores da frente de origem | nonconformityId → detalhe NC/ciclo | Implementado no checkpoint |
| NONCONFORMITY_APPROVED / REJECTED | Tratamento / NC | Responsável da correção | nonconformityId → detalhe NC/ciclo | Implementado no checkpoint |
| NONCONFORMITY_REINSPECTION_LINKED | Tratamento / NC | Gestores da frente de origem | nonconformityId → detalhe NC/vínculo | Implementado no checkpoint |
| SCHEDULE_CANCELLATION_REQUESTED | Agenda / programação | Gestores da frente histórica da reserva | scheduleId → programação exata | Implementado no checkpoint |
| SCHEDULE_CANCELLATION_APPROVED / REJECTED | Agenda / programação | Responsável e solicitante, sem duplicar UUID | scheduleId → programação exata | Implementado no checkpoint |
| Demais SCHEDULE_* de alteração da reserva | Agenda / programação | Responsável da reserva | scheduleId → programação exata | Implementado no checkpoint |
| EQUIPMENT_RELEASED / BLOCKED | Frota / equipamento | Gestores da frente da decisão | orderId/revisionId → revisão de fundamento; motivo preservado | Implementado e validado por HTTP, replay e transferência (NotificationIntegrationIT) |
| REVISION_SEALED | Execução / revisão | Nenhum aviso adicional | Fato técnico na outbox; NC e conclusão têm seus avisos próprios | Sem destinatários deliberadamente |
| REPORT_AVAILABLE | Documentos / documento | Responsável da inspeção e gestores da frente histórica | OS/revisão exatas → execução preservada | Implementado; replay e rollback total comprovados (NotificationIntegrationIT) |
| SYNCHRONIZATION_CONFLICT | Sincronização / operação | Ator proprietário do dispositivo/operação | OS/revisão autorizadas do comando → execução; recibo CONFLICT preservado | Implementado; recibo e evento atômicos, replay sem novo aviso (NotificationIntegrationIT) |

## Identidade, replay e legado

A outbox gera eventId uma vez por fato e transporta schemaVersion, aggregateId, version e occurredAt. O relay usa aggregateId como chave Kafka. A inbox grava consumidor/eventId e fingerprint junto aos avisos; UNIQUE(evento_id,destinatario_id) impede duplicação. Repetir eventId com carga divergente é rejeitado. Retry do comando de negócio deve recuperar o resultado e não gerar outro evento.

Eventos antigos sem recipientIds não fornecem evidência de audiência histórica. A compatibilidade atual conserva somente ServiceOrderOpened → actorId; os demais são processados sem criar novos avisos. Não calcular gestores atuais para preencher uma audiência antiga. Avisos já persistidos continuam consultáveis, incluindo leitura. Essa política evita atribuir audiência histórica sem prova; não recria avisos retroativamente.

## Estados observáveis

Commit de negócio/outbox significa fato durável. Publicação confirmada pelo broker permite marcar publicado_em; não comprova inbox nem leitura. Notificação persistida na inbox significa disponibilidade na caixa para o destinatário autorizado. A consulta não marca leitura; lida_em nasce somente da ação explícita. Não há confirmação de push/e-mail no MVP.

A validação de decisão de uso consulta a decisão imutável por equipamento/versão/revisão/tipo, preservando sua frente mesmo quando a inspeção de fundamento pertence à frente anterior. Abrir qualquer origem revalida o acesso atual; revogação posterior pode impedir sua consulta.

Em Sincronização, a identidade do agregado deriva do par dispositivo/operação para respeitar a chave composta do recibo. Origem inexistente conserva o recibo de conflito sem fabricar aviso/link. Rejeições e falhas técnicas não anunciam aplicação nem criam um conflito fictício.
