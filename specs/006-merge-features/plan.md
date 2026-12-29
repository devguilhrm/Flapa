# Plano de incorporação

1. Ler arquitetura, superprompt RB/A/IND, ADRs 003/005–008, contratos e evidências E5–E7; comparar conteúdo e histórico.
2. Confirmar o snapshot comum: `1cd7a3d` (005) e `fb144d0` (004) têm conteúdo idêntico em frontend, docs, specs e Java. O merge Git bruto gera conflitos add/add artificiais porque os hashes divergem. Preservar o vínculo de merge e aplicar a diferença real de conteúdo a partir desse snapshot.
3. Incorporar UI compartilhada, Radar e checklist; resolver conflitos reais por responsabilidade. Preservar código e migrations do backend da 005.
4. Adaptar consultas de inspeções/NC/ocorrências e ocultação contextual; regressões antes das correções de semântica.
5. Executar gates e navegador real, registrar resultados/pendências e commits locais por responsabilidade.

## Arquivos sensíveis

- `app/App.tsx`, navegação e contexto: manter rotas/permissões e montagem segregada da 005; incorporar reset de rolagem da 004.
- `registros/presentation/hooks/useInspecoes.ts` e painéis: manter HTTP/URL/retry/refresh e aplicar cards/filtros/gestos/detalhes da 004.
- `AreaRespostas`, `ChecklistPagina`, `FormularioChecklist`: proteger observações/arquivos/fila e manter acesso ao salvamento.
- `CardAgenda`/`SwipeRow`: preservar cancelar por motivo/versão no servidor e ações por teclado; distinção entre demonstração e central.
- Filtros da frota: apresentação da 004 com valores UUID e referências centrais da 005.
- `vite.config.ts`, package/lock: unir setup absoluto/tipos Node com proxy, shell offline e engines.

## Arquivos auxiliares

A árvore React adicional na raiz `src/` não é importada pelo frontend Vite e duplicaria a implementação em `frontend/src/`; não incorporar. `.work` contém capturas e scripts temporários, sem consumidor produtivo. Os pacotes `.agents` da 004 contêm catálogos/referências de design, sem imports produtivos; não copiar dependências de ferramentas para o produto. Placeholders `.gitkeep` sem código não constituem refinamento. Recursos efetivamente importados pela interface permanecem em `frontend/src`.
