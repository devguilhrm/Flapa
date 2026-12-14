# Rascunho de definição e fato de publicação

Proprietário: `checklists`. Migrations V24/V25. Decisão: [ADR 007](../../adr/007-checklist-definition-drafts.md).

| Tabela | Chave e dados | Garantia |
| --- | --- | --- |
| rascunho_modelo_checklist | id; autor_id → usuario | Raiz de lock e escopo privado do autor |
| versao_rascunho_checklist | (rascunho_id,numero); definicao JSONB; salva_em | Snapshot temporal imutável, sequência sem saltos e versão-base concorrente |
| publicacao_checklist | versao_id → versao_checklist; autor_id → usuario; publicada_em | Um fato de publicação por versão; replay não substitui autoria ou horário |

O JSONB é a composição hierárquica ainda incompleta do formulário, com IDs de modelo/versão/grupos/itens. Não substitui `modelo_checklist`, `versao_checklist`, `grupo_checklist` e `item_checklist`. Categoria não escolhida pode ser null no rascunho e precisa ser válida ao publicar. Publicação já existente impede novos snapshots. Conteúdo histórico permanece preservado, sem transformar edição incompleta em pergunta publicada ou dado operacional.

As dependências funcionais são id → autor na raiz; (rascunho_id,numero) → definição e instante no histórico; versao_id → autor e instante no fato de publicação. Snapshots sucessivos conservam deliberadamente conteúdo repetido; não são projeções que devam ser reconciliadas com cadastro atual. Não há backfill de autoria em versões históricas.

Fluxo de código: ChecklistDraftController → ChecklistDraftService → ChecklistDraftRepository/JdbcChecklistDraftRepository. A publicação existente passa por ChecklistService e JdbcChecklistRepository. ChecklistCatalogIT verifica isolamento de autor, versão, replay, disputa de duas transações e escritas SQL que tentam alterar snapshots ou inserir nova edição após publicação.
