# Evidências de execução

Atualização da Feature 006: os refinamentos abaixo foram conciliados com as integrações da 005. Decisões vigentes de modos, ocultação, evidências, origem dos dados e validação estão na [união das features](../006-merge-features/integration-report.md). Números de validações antigas permanecem como evidência histórica.


- [x] Referências remotas conferidas por fetch; origem em `16637eb`.
- [x] Branch `feature-003` criada no FLAPA; Git aninhado vazio preservado em target.
- [x] Regressão da listagem falhou pela ausência da região antes da implementação.
- [x] Listagem restaurada junto à agenda e aos filtros de ocorrências.
- [x] Tipos conflitantes corrigidos e arquivos de dados repostos.
- [x] Seções de ordens, cálculos e consolidação da visão geral separados.
- [x] `npm run typecheck` aprovado.
- [x] `npm run lint` aprovado.
- [x] 280 testes em 47 arquivos aprovados.
- [x] Build Vite concluído.
- [x] Revisão de arquitetura e limitações documentadas.

CI preparado; execução remota não observada. Backend Java não foi alterado e sua suíte Maven não foi reexecutada nesta entrega de frontend.

## Correção do setup no CI — 28/12/2026

- [x] Reproduzir a resolução incorreta de `src/test/setup.ts` na raiz do repositório.
- [x] Resolver o setup pela URL de `vite.config.ts` e incluir os tipos do Node usados pela configuração.
- [x] Proteger o caminho absoluto com teste de regressão e aguardar o carregamento sob demanda no teste de navegação.
- [x] Registrar o resultado final da suíte completa, lint e build.

Validação local: `npm run lint` e `npm run build` (inclui `npm run typecheck`) aprovados. `npm run test:run` aprovou 65 arquivos e 389 testes, usando `NODE_OPTIONS=--no-experimental-webstorage` no Node 26.15.0 local para evitar interferência do armazenamento nativo com o jsdom. O CI usa Node 22; sua nova execução remota ainda não foi observada. A regressão inicial reproduziu o caminho incorreto antes da correção; os testes de configuração e navegação passaram após os ajustes.
