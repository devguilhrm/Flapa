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

## Integração frontend — consultas e contratos

- GET /nonconformities exige workFrontId autorizado, aceita responsibleId/status e limit (1–100)/offset (>=0), ordenação aberta_em/id e filtra antes de paginar.
- Detalhe e listagem recuperam cycleId do ciclo ainda aberto; null quando não existe, inclusive após decisão. Outro usuário pode recuperar o ID e verificar o ciclo.
- Respostas HTTP de consultas possuem DTOs explícitos, mantendo os nomes JSON v1. Mapas internos SQL não são contratos HTTP.
- Erros usam code/detail/fieldErrors, inclusive 401/403, JSON inválido e parâmetros inválidos. Validação de corpo informa campo e mensagem sem expor valores enviados.
