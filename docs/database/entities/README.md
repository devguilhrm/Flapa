# Entidades do banco — da tabela ao código

Coleção didática do modelo aplicado, atualmente com **45 tabelas de negócio/infraestrutura até V25**. As páginas originais de 36 tabelas são complementadas pelos registros de perfil, agenda, retirada de evidência, início programado, preparação da inspeção e [rascunho/autoria de checklist](checklist-definition-draft.md). O controle interno `flyway_schema_history` não integra essa contagem. O vínculo em `execucao_agendamento` pertence à Agenda e preserva OS, revisão, checklist, ator e versão-base do início. Consulte a migration V22, ScheduledOrders e SchedulingIntegrationIT para suas garantias.

## Como usar

Escolha a tabela abaixo. Leia seu significado e campos, siga os arquivos na ordem proposta e confronte a regra com a migration e o teste indicado. O nome da tabela não determina o tamanho do agregado. Uma relação muitos-para-muitos ou uma trilha pode existir sem classe de domínio própria.

[Guia de arquitetura](../../architecture-master-guide.md) · [Domínio e arquitetura](../../learning/02-domain-and-architecture.md) · [Mapa Java por arquivo](source-map.md) · [Modelo aplicado](../applied-model.dbml)

| Módulo proprietário | Tabela / página | Papel |
|---|---|---|
| `access` | [frente_trabalho](work-front.md) | Escopo organizacional |
| `access` | [usuario](user.md) | Identidade local |
| `access` | [usuario_frente](user-work-front.md) | Associação de autorização |
| `access` | [usuario_perfil_operacional](../../../specs/005-mvp-full-integration/spec.md) | Perfil declaratório MVP (V13) |
| `analytics` | [amostra_radar](radar-sample.md) | Fato mensal declarado |
| `analytics` | [causa_amostra_radar](radar-sample-cause.md) | Detalhamento do Pareto |
| `checklists` | [grupo_checklist](checklist-group.md) | Parte da versão |
| `checklists` | [item_checklist](checklist-item.md) | Pergunta e regras de resposta |
| `checklists` | [modelo_checklist](checklist-model.md) | Identidade do formulário |
| `checklists` | [versao_checklist](checklist-version.md) | Conteúdo versionado |
| `documents` | [relatorio_ordem_servico](service-order-report.md) | Documento preservado |
| `fleet` | [categoria_equipamento](equipment-category.md) | Classificação de compatibilidade |
| `fleet` | [equipamento](equipment.md) | Entidade com comportamento |
| `fleet` | [fabricante](manufacturer.md) | Referência de frota |
| `fleet` | [historico_equipamento](equipment-history.md) | Registro auditável |
| `fleet` | [lotacao_equipamento](equipment-allocation.md) | Histórico temporal de vínculo |
| `fleet` | [modelo_equipamento](equipment-model.md) | Referência de modelo físico |
| `nonconformities` | [acao_corretiva](corrective-action.md) | Intervenção submetida |
| `nonconformities` | [ciclo_tratamento](treatment-cycle.md) | Tentativa de correção |
| `nonconformities` | [componente](component.md) | Referência da classificação |
| `nonconformities` | [historico_nao_conformidade](nonconformity-history.md) | Trilha de tratamento |
| `nonconformities` | [nao_conformidade](nonconformity.md) | Agregado de tratamento |
| `nonconformities` | [nao_conformidade_revisao](nonconformity-revision-link.md) | Vínculo histórico |
| `nonconformities` | [tipo_defeito](defect-type.md) | Referência do defeito |
| `nonconformities` | [validacao_correcao](correction-review.md) | Decisão independente |
| `notifications` | [evento_processado](inbox-event.md) | Deduplicação de consumo |
| `notifications` | [notificacao](notification.md) | Entrega interna por destinatário |
| `platform` | [evento_saida](outbox-event.md) | Transporte durável |
| `scheduling` | [agendamento_ordem_servico](service-order-schedule.md) | Reserva por identidade |
| `scheduling` | [historico_agendamento](service-order-schedule.md) | Trilha imutável (V16/V18) |
| `scheduling` | [pedido_cancelamento_agendamento](service-order-schedule.md) | Pedido e decisão (V16) |
| `serviceorders` | [auditoria](service-order-audit.md) | Trilha da ordem |
| `serviceorders` | [confirmacao_manifesto](manifest-confirmation.md) | Concordância autenticada |
| `serviceorders` | [evidencia_resposta](answer-evidence.md) | Arquivo de execução |
| `serviceorders` | [evidencia_removida](answer-evidence.md#retirada-em-rascunho-v21) | Retirada lógica com ator, motivo e versão |
| `serviceorders` | [preparacao_revisao](inspection-preparation.md) | Contexto, leituras e recibo versionados (V23) |
| `serviceorders` | [ordem_servico](service-order.md) | Agregado de execução |
| `serviceorders` | [resposta_ordem_servico](service-order-answer.md) | Filho da revisão |
| `serviceorders` | [revisao_ordem_servico](service-order-revision.md) | Agregado de conteúdo |
| `synchronization` | [dispositivo](device.md) | Propriedade do cliente offline |
| `synchronization` | [operacao_sincronizacao](sync-operation.md) | Recibo e identidade duráveis |

## Percursos recomendados

- Identidade: [usuário](user.md) → [associação](user-work-front.md) → [frente](work-front.md).
- Frota: [modelo físico](equipment-model.md) → [equipamento](equipment.md) → [lotação](equipment-allocation.md) → [histórico](equipment-history.md).
- Formulário: [modelo](checklist-model.md) → [versão](checklist-version.md) → [grupo](checklist-group.md) → [item](checklist-item.md).
- Execução: [ordem](service-order.md) → [revisão](service-order-revision.md) → [resposta](service-order-answer.md) → [evidência](answer-evidence.md) → [confirmação](manifest-confirmation.md) → [PDF](service-order-report.md).
- Tratamento: [NC](nonconformity.md) → [ciclo](treatment-cycle.md) → [ação](corrective-action.md) → [decisão](correction-review.md).
- Transporte: [operação offline](sync-operation.md) → [outbox](outbox-event.md) → [inbox](inbox-event.md) → [notificação](notification.md).
- Indicadores: [amostra](radar-sample.md) → [causas](radar-sample-cause.md).

## Limites desta documentação

As relações e os tipos são do DBML aplicado. Checks, índices parciais e triggers exigem ler SQL; o modelo alvo expandido não prova implementação. Os inventários textuais e números de linha ajudam a navegar, mas precisam ser revistos após refatorações. Os testes citados são cenários reais relacionados, não um certificado de cobertura completa por tabela.
