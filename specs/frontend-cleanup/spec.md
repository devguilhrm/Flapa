# Frontend na branch feature-003

Atualização da Feature 006: os refinamentos abaixo foram conciliados com as integrações da 005. Decisões vigentes de modos, ocultação, evidências, origem dos dados e validação estão na [união das features](../006-merge-features/integration-report.md). Números de validações antigas permanecem como evidência histórica.


O frontend do Saga deve ser incorporado ao repositório FLAPA após correção de imports, limpeza de tipos, formatação e melhoria das responsabilidades. A execução npm permanece independente do Maven. O Git é o da raiz do FLAPA.

## Aceites

- Equipamento e checklist conservam seus comportamentos cobertos pela suíte existente.
- Ordens mostram registros, busca por código/equipamento/responsável e filtro de situação, junto às abas e filtros de ocorrências de Jônathas.
- Abrir últimas ocorrências e tratar uma NC continua funcionando pela aba correspondente.
- Cálculos da visão geral permanecem determinísticos nos exemplos existentes e não acessam navegador no núcleo.
- Tipagem, formatação, verificação de domínio/aplicação, testes e build passam antes dos commits.
- A documentação distingue princípios, mudanças e acoplamentos legados ainda existentes. Login demonstrativo e build não representam homologação com o backend.

## Regressão do CI — inicialização do Vitest

O setup deve ser resolvido a partir de `frontend/vite.config.ts`, por caminho absoluto, sem depender do diretório corrente do processo. A suíte deve executar pelo comando padrão `npm run test:run`, sem exigir a configuração alternativa de validação. O teste `scripts/vite-config.test.mjs` protege esse contrato. Testes de navegação devem aguardar o carregamento sob demanda da página antes de verificar o efeito de rolagem.
