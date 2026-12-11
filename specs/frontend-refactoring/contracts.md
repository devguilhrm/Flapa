# Contratos literais conferidos após a migração

Comparação por AST TypeScript entre o snapshot anterior à refatoração e o código atual. Parâmetros de templates são normalizados como `${}`; IDs e formatos completos continuam protegidos pelos testes dos fluxos.

| Chave ou rota | Consumidores atuais |
| --- | --- |
| `/checklist` | `frontend/src/app/navigation.ts` |
| `/checklist?equipamentoId=${}` | `frontend/src/modules/indicadores/visao-geral/application/consolidar.ts` |
| `/configuracoes` | `frontend/src/app/navigation.ts` |
| `/equipamentos` | `frontend/src/app/layout/AppLayout.tsx`, `frontend/src/app/navigation.ts`, `frontend/src/modules/equipamentos/cadastro/infrastructure/observador-historico.ts` |
| `/inspecao-campo` | `frontend/src/app/layout/AppLayout.tsx`, `frontend/src/app/navigation.ts`, `frontend/src/modules/indicadores/visao-geral/application/consolidar.ts`, `frontend/src/modules/indicadores/visao-geral/presentation/pages/PaginaHome.tsx`, `frontend/src/modules/inspecoes/agenda/presentation/pages/InspecoesTecnicoPagina.tsx` |
| `/inspecoes` | `frontend/src/app/layout/AppLayout.tsx`, `frontend/src/app/navigation.ts`, `frontend/src/modules/indicadores/visao-geral/presentation/pages/PaginaHome.tsx`, `frontend/src/modules/inspecoes/campo/presentation/pages/PaginaInspecaoCampo.tsx` |
| `/inspecoes?${}` | `frontend/src/modules/indicadores/visao-geral/presentation/pages/PaginaHome.tsx` |
| `/inspecoes?aba=nao-conformidades&ocorrencia=${}` | `frontend/src/modules/indicadores/visao-geral/presentation/pages/PaginaHome.tsx`, `frontend/src/modules/inspecoes/ocorrencias/application/registrar-historico.ts` |
| `/inspecoes?busca=${}` | `frontend/src/modules/indicadores/panorama/presentation/components/PanoramaTecnicos.tsx`, `frontend/src/modules/indicadores/visao-geral/application/consolidar.ts` |
| `/inspecoes/${}/checklist` | `frontend/src/modules/indicadores/visao-geral/application/consolidar.ts` |
| `/radar-metricas` | `frontend/src/app/App.tsx`, `frontend/src/app/navigation.ts` |
| `flapa-agenda-exemplos-v1` | `frontend/src/modules/inspecoes/agenda/infrastructure/repositorio-exemplo.ts` |
| `flapa-agenda-v1` | `frontend/src/modules/inspecoes/agenda/infrastructure/repositorio-local.ts` |
| `flapa-checklist-inspecao-${}` | `frontend/src/modules/checklists/execucao/infrastructure/rascunho-local.ts` |
| `flapa-checklist-modo-demo` | `frontend/src/modules/checklists/execucao/infrastructure/repositorio-modo-local.ts` |
| `flapa-checklist-rascunho-${}-${}` | `frontend/src/modules/checklists/preenchimento/infrastructure/rascunhos-local.ts` |
| `flapa-equipamentos-entrada-frota-v1` | `frontend/src/modules/equipamentos/cadastro/infrastructure/repositorio-local.ts` |
| `flapa-equipamentos-v1` | `frontend/src/modules/equipamentos/cadastro/infrastructure/repositorio-local.ts` |
| `flapa-historico-operacional-v1` | `frontend/src/modules/indicadores/historico/infrastructure/repositorio-local.ts` |
| `flapa-inspecao-campo-demo-v1` | `frontend/src/modules/inspecoes/campo/infrastructure/repositorio-local.ts` |
| `flapa-manutencao-ordens-v1` | `frontend/src/modules/manutencao/planejamento/infrastructure/repositorio-local.ts` |
| `flapa-ocorrencias-v1` | `frontend/src/modules/inspecoes/ocorrencias/infrastructure/repositorio-local.ts` |
| `flapa-periodo-conclusoes-sessao` | `frontend/src/modules/indicadores/conclusoes/infrastructure/repositorio-sessao.ts` |
| `flapa-preferencias-interface` | `frontend/src/modules/configuracoes/preferencias/infrastructure/repositorio-local.ts` |
| `flapa-tema-escuro` | `frontend/src/modules/configuracoes/preferencias/infrastructure/tema-local.ts` |
| `flapa:modo-checklist` | `frontend/src/components/checklists/AlternadorArmazenamentoChecklist.tsx`, `frontend/src/modules/checklists/execucao/presentation/hooks/useExecucaoChecklist.ts`, `frontend/src/modules/checklists/preenchimento/presentation/hooks/useChecklist.ts` |
| `flapa:usuario-demonstracao` | `frontend/src/modules/acessos/sessao/infrastructure/repositorioSessaoSeed.ts` |

## Diferenças

Ausentes após o movimento: [].

Novos literais: [].

A comparação verifica chaves e rotas declaradas, não substitui compatibilidade dos payloads, chamadas HTTP ou autorização do servidor.
