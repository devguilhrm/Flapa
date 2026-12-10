# Base importada do frontend

Extração realizada em 10/12/2026 da branch `style/melhorias-visuais`, commit `16637ebc1b6db6bc2b3ee4e33bad27a5fa4a0453`, após fetch e pull fast-forward.

Foram exportados 381 arquivos versionados da pasta frontend. O código da aplicação, package.json, lockfile e configuração Vite foram preservados byte a byte. Apenas documentação foi ajustada para navegação independente; instruções locais, ignore e dois guias de design correspondentes ao frontend foram incluídos.

O Git desta pasta foi inicializado vazio em main, sem commits e sem remoto. Nenhum histórico Git foi copiado. O repositório do backend ignora `/frontend/`, permitindo publicação separada. O código de origem não foi corrigido nesta importação.

**Decisão posterior:** a pedido do usuário, o frontend passou a ser versionado no repositório FLAPA, na branch `feature-003`. O `.git` vazio da importação foi preservado em `target/frontend-empty-git-backup`, fora da árvore versionada. A descrição acima registra apenas o momento da importação. O estado atual está na [revisão de código](revisao-codigo-feature-003.md).

## Verificação observada

- `npm ci --no-audit --no-fund`: concluído; Node 18.18.1/npm 9.8.1. Uma dependência transitiva emitiu aviso de engine exigindo Node 20 ou >=22.
- `npm run typecheck`: falhou por declarações duplicadas em `src/models/checklistsModel.ts` e `src/modules/equipamentos/cadastro/domain/dados.ts`, além de incompatibilidade de item de checklist (`grupo_id`).
- `npm run build`: bloqueado pela mesma falha de tipagem, antes da geração do bundle.
- `npm run test:run`: 274 testes passaram e 5 falharam; 45 arquivos aprovados e 2 com falhas. Os arquivos com falhas foram `src/app/App.test.tsx` e `src/features/inspecoes/test/InspecoesPagina.test.tsx`.

Não houve inspeção visual de navegador ou homologação HTTP com o backend. O proxy importado continua apontando para `http://127.0.0.1:8000`; sua adequação ao backend de destino será uma alteração posterior explícita.

## Correção após a importação

Os arquivos demonstrativos `inspecoes.ts` e `checklists.ts` foram movidos de `src/components/data/` para `src/data/`, caminho usado pelos imports da aplicação. Também foram corrigidos o reexport duplicado dos tipos de checklist, a ausência de `grupo_id` no tipo legado e campos duplicados no tipo de equipamento. Após isso, `npm run typecheck` e `npm run build` passaram. A suíte terminou com 276 testes aprovados e 3 falhas em `App.test.tsx` e `InspecoesPagina.test.tsx`. A execução no navegador e a API do backend ainda precisam de verificação própria.
