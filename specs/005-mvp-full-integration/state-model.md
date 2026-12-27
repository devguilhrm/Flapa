# Estados e proveniência operacional

Decisões aceitas em 12/12/2026. Esta tabela define o contrato alvo; a marcação de entrega está nas tarefas e no progresso.

| Conceito | Estado/fato | Autor e instante | Próxima operação |
| --- | --- | --- | --- |
| Inspeção | OPEN: criada, sem início | criador/aberta_em centrais | iniciar ou cancelar |
| Inspeção | IN_PROGRESS: início recebido | responsável/iniciada_em centrais | editar revisão, concluir ou cancelar com motivo |
| Inspeção | COMPLETED: revisão selada e confirmada | executor/concluida_em centrais | emitir PDF, retificar; não cancelar conteúdo histórico |
| Inspeção | CANCELLED | gestor/cancelada_em/motivo centrais | consulta histórica |
| Revisão | DRAFT | autor/criada_em; versão em cada alteração de filhos | responder/anexar, selar com pendências resolvidas |
| Revisão | SEALED | selador/selada_em/hash/manifesto | confirmar, emitir documento; correção em nova revisão |
| Confirmação | recebida | signatário/recebida_em/intenção/hash | replay recupera fato; não substitui certificado |
| Documento | ausente ou persistido | emissor/bytes/hash/template da revisão | retry idempotente, download autorizado |
| Programação | RESERVED | equipamento, responsável e intervalo [início,fim) | reprogramar, pedir cancelamento, atender |
| Pedido de cancelamento | pendente, aceito ou recusado | solicitante e decisor distintos por papel; motivos/instantes | pedido sozinho conserva reserva |
| Programação | FULFILLED | programação ID + inspeção concluída + PDF | consulta; não correlacionar apenas por dia |
| Programação | CANCELLED | gestor/motivo; intervalo desocupado | consulta histórica |
| NC | OPEN, ASSIGNED, IN_PROGRESS, AWAITING_REVIEW, COMPLETED, CANCELLED | origem/atribuição/submissão/decisão e ciclo corrente | verificação diferente do executor; reprovação permite novo ciclo |
| Equipamento | ativo/baixado | cadastro/histórico | reativação não libera operação |
| Equipamento | disponível/em manutenção | fato operacional próprio | não inferir de ativo |
| Equipamento | liberado/bloqueado/não decidido | decisão explícita e impedimentos altos/críticos | resolução de NC não libera sozinha |
| Equipamento | parado/operando | registro operacional próprio | não inferir de duração de NC |

Não existe validação genérica do gestor para concluir inspeção. Dados offline possuem horário declarado do dispositivo separado do horário de recebimento. Frente histórica é a da inspeção/amostra/reserva e não muda ao transferir o equipamento. Instantes HTTP são ISO-8601 UTC; dias de negócio usam America/Recife.

## Avisos internos — E7

| Fato/estado | Garantia observável | Próxima operação |
| --- | --- | --- |
| Outbox pendente | Commit do negócio preservou evento e audiência; publicado_em ausente | Relay tenta publicar sem perder backlog |
| Publicação confirmada | Broker confirmou envio; queda antes da marcação pode repetir o mesmo evento | Inbox deduplica e confirma transação antes do offset |
| Disponível na caixa | Notificação persistida por evento/destinatário; origem/frente preservadas | Consulta autorizada, navegação ou leitura explícita |
| Lida | lida_em central nasce da ação do destinatário e não é sobrescrito | Consulta histórica; reenvio preserva a primeira leitura |
| DLT | Falha de consumo esgotou retry; identidade/carga preservadas | Corrigir causa e reenviar a carga original |

Desligar contador/resumo não remove fatos. Documento, decisão de uso e conflito de sync têm eventos próprios, sem concluir/aprovar/liberar por consequência. Disponível na caixa e lida não representam push/e-mail entregues.
