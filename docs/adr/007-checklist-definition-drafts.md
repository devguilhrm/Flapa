# ADR 007 — Rascunho de definição e autoria da publicação

Estado: adotada na Feature 005, em 14/12/2026.

## Contexto

O catálogo publicado já preserva grupos, itens e regras em tabelas relacionais. A publicação pela web precisa admitir preparação incompleta, retomada em outra sessão, concorrência e recuperação de resposta perdida sem escrever na versão publicada. A escolha corporativa por categoria e a publicação por técnico foram aceitas no escopo vigente.

## Decisão

Checklists possui rascunhos privados por autor em `rascunho_modelo_checklist` e snapshots em `versao_rascunho_checklist` (V24). O JSONB representa a árvore de edição ainda incompleta; a representação publicada permanece normalizada. A redundância entre snapshots é temporal, preservada por trigger e sem reconciliação com cadastros posteriores. Não há importação de exemplos nem backfill.

Uma gravação usa ID do rascunho, versão-base e conteúdo. Lock da raiz serializa os escritores. A versão produzida é a base mais um. Snapshot existente com conteúdo igual recupera o recibo original; outra carga para a mesma base conflita. A aplicação revalida autor ativo em lista/detalhe/escrita. Rascunhos de outro autor retornam 404. Publicação da versão impede novas edições do rascunho; o snapshot anterior continua consultável pelo autor.

A V25 registra um fato imutável de publicação por versão, com ator e relógio central. Versões históricas anteriores não recebem autoria fictícia. Ausência de autoria/data retorna null na consulta corporativa. O perfil MVP continua declaratório, conforme ADR 005.

A interface separa rascunho de definição e respostas de execução. Após iniciar envio, mantém o snapshot para retry. Conflito de rascunho mostra os dois conteúdos e exige escolha explícita antes de outra gravação. Uma publicação rejeitada com 400/422 pode ser corrigida por novo comando, preservando a definição. Falha de rede mantém a mesma identidade.

## Alternativas e efeitos

Editar as tabelas publicadas quebraria a imutabilidade. Armazenar somente no navegador não permitiria retomada central. Criar tabelas incompletas de publicação com nulabilidade ampla enfraqueceria as invariantes da versão efetiva. O snapshot privado é limitado à árvore editável, exige limites de grupos/itens/textos e não participa de indicadores operacionais.

GET do catálogo é corporativo para atores ativos, com filtros antes da paginação e conteúdo preservado inclusive arquivado. Essa consulta não concede acesso a ordens de outro usuário. Reenvio da criação de revisão recupera identidade/conteúdo existentes antes de verificar elegibilidade atual: arquivar o checklist só impede novas execuções, sem invalidar o replay das existentes.

Evidências: ChecklistCatalogIT, ServiceOrderApiIT e E2E de publicação/agenda/execução. Estado de validação e limites em [progresso](../../specs/005-mvp-full-integration/progress.md).
