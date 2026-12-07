# Fluxo operacional de ordens de serviço

Implementar o fluxo descrito em [features](../../docs/features.md) e [contrato HTTP](../../docs/api-guide.md), usando identidade JWT, frente histórica e controle de versão. Ordem, revisão, evidência, NC, ciclo, confirmação e PDF têm identidades distintas.

## Aceites

- Abertura idempotente por UUID/contexto e acesso negado entre frentes.
- Cancelamento com motivo/instante, auditoria e evento atômicos; concorrência confirma apenas uma escrita.
- Checklist publicado imutável; respostas do checklist correto e lote atômico.
- Evidência verificada pertence a um item; reutilização de ID em outro item conflita.
- Selagem exige pendências resolvidas e classificação completa; retificação preserva origem e não duplica NC referenciada.
- PDF privado preserva conteúdo/hash da revisão confirmada.
- Correção verificada por outra pessoa e sobre o ciclo corrente; reprovação conserva a tentativa anterior.
- Recibo offline recuperável após perda de ACK; Kafka não duplica notificações em replay.
- Atendimento de agenda por ID e indicadores sem duplicação por revisão/foto.

As extensões ainda não implementadas estão explicitamente separadas em features. Não promovê-las a aceites concluídos com base apenas em diagramas.
