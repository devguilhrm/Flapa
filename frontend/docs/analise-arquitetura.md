# Análise da arquitetura do frontend

Documento histórico de 01/12/2026. A refatoração posterior removeu os diretórios globais descritos abaixo. Consulte o [progresso atual](../../specs/frontend-refactoring/progress.md) antes de usar os caminhos ou a ordem de migração deste registro.

Revisão em 01/12/2026. Escopo: `frontend/src/`, configuração, testes e documentação. Critério: limites de `AGENTS.md`, clareza para quem está começando e preservação dos fluxos existentes.

## Diagnóstico

| Prioridade | Evidência | Consequência | Direção |
| --- | --- | --- | --- |
| Alta | `features/checklists/components/lógica/useChecklist.ts` e `useExecucaoChecklist.ts` ainda chamam serviços legados agrupados em `services/checklists/`. | Estado React e operações de execução e rascunho continuam acoplados. | Migrar os serviços para contratos, casos de uso e adaptadores HTTP/local em `modules/checklists/`. Os hooks devem apenas coordenar a tela. |
| Alta | `features/home/homeDados.ts` lê cinco fontes e `localStorage`, cria registros e calcula indicadores no mesmo arquivo. | Fica difícil testar regras sem navegador e identificar a origem de cada número. | Separar fontes em `infrastructure/`, montagem em `application/` e cálculo puro em `domain/`; a página consome o caso de uso. |
| Média | `services/`, `models/`, `data/` e `features/` ainda coexistem com `modules/`. | O iniciante precisa conhecer dois mapas de pastas para achar um fluxo. | Migrar por fluxo completo, atualizar todos os consumidores e remover as pontes legadas após cada migração. |
| Média | `styles/global.css`, `sistema.css`, `refinamentos.css`, `temas.css` e `padrao-operacional.css` sobrescrevem seletores de páginas. | A aparência depende da ordem de importação e efeitos colaterais entre telas. | Manter tokens e resets globais; mover regras específicas para `presentation/styles/` do módulo dono. |
| Baixa | Não há comando de lint no `package.json`; os arquivos legados usam nomes e formatação inconsistentes. | Revisões repetem verificações manuais. | Adicionar regras de import entre camadas e formatação depois da migração dos caminhos, para evitar ruído em massa. |
| Baixa | `PaginaHome` ainda gera um chunk de cerca de 351 kB antes de gzip. | A visão geral continua sendo a rota mais pesada. | Dividir gráficos e consultas secundárias quando houver medição de carregamento em navegador. |
| Baixa | `assets/logo-sidebar.png` adiciona cerca de 596 kB ao build. | A imagem aumenta a transferência inicial do layout. | Criar uma versão otimizada mantendo a aparência do logo e comparar o resultado no navegador. |

## O que foi separado nesta revisão

`modules/equipamentos/cadastro/` é o exemplo concreto da estrutura exigida:

```text
domain/          dados.ts, contratos.ts, regras.ts
application/     cadastro.ts
infrastructure/  repositorio-local.ts, dados-exemplo.ts, observador-historico.ts
presentation/    pages/, components/, hooks/, styles/
tests/           domínio, aplicação e interface
```

O caso de uso recebe repositório, observador do histórico e gerador de ID por injeção. A regra de duplicidade e a busca são puras. O `localStorage` fica no repositório. A página renderiza componentes pequenos; o hook lida apenas com interação e mensagens. O CSS de equipamentos foi dividido por base, resumo, lista, detalhe, formulário e responsividade, mantendo a ordem original. Controllers sem consumidores e o serviço de evidências em memória sem consumidores foram removidos.

O arquivo `services/equipamentos/cadastro.ts` permanece como ponte para fluxos legados. Essa ponte deve ser removida junto com os imports restantes em checklist, inspeções e visão geral. O código novo usa `app/composicao.ts`.

Os serviços legados foram agrupados por fluxo em `services/checklists/`, `services/inspecoes/` e `services/equipamentos/`, sem reclassificar sua lógica mista como infraestrutura limpa. Os componentes compartilhados foram agrupados por função em `components/checklists/`, `navigation/`, `layout/`, `theme/` e `hooks/`. Agenda e indicadores agora usam `presentation/components/` e `presentation/styles/`.

As configurações foram movidas para `modules/configuracoes/preferencias/`. Leitura, gravação e remoção ficaram no repositório local; o caso de uso fornece os valores padrão e o hook apenas apresenta o resultado e as falhas.

O período de conclusões foi dividido em cálculo puro no domínio, leitura e gravação no caso de uso e `sessionStorage` na infraestrutura.

A preferência de armazenamento dos checklists passou a ter um único repositório local e um caso de uso. A busca de inspeção em rascunho na API também saiu do hook e foi dividida em adaptador HTTP e caso de uso. A execução e os rascunhos de checklist ainda dependem de serviços globais, conforme a prioridade alta acima.

A inspeção de campo foi movida para `modules/inspecoes/campo/`. A página salva por um caso de uso, mostra falhas de gravação e mantém a chave local existente. As pendências de checklist são calculadas por uma regra pura.

Edição, remoção e restauração da agenda passaram por `application/alterar.ts`; a composição apenas injeta os repositórios locais e de exemplos.

As páginas passaram a carregar por rota. A composição da preferência usada no layout ficou isolada em `app/composicao/checklists.ts`, evitando carregar todos os adaptadores na entrada. No build desta revisão, o JavaScript inicial caiu de cerca de 755 kB para 265 kB antes de gzip; os arquivos CSS das páginas também são gerados por rota.

## Ordem de migração restante

1. Checklists: separar modelo, execução, rascunho e cliente HTTP; transferir as preferências do hook para um adaptador. Preservar as chaves locais e contratos da API.
2. Inspeções e ocorrências: migrar serviços, modelos e dados de exemplo para módulos próprios; manter o tratamento e o histórico existentes.
3. Visão geral: separar montagem das fontes e cálculos; trocar imports de serviços globais por casos de uso. Confirmar números dos indicadores nos testes atuais.
4. Agenda e indicadores: revisar componentes longos (`SwipeRow`, `GlideSelect`) por responsabilidade, sem fragmentar lógica de gesto apenas por tamanho.
5. Estilos compartilhados: reduzir sobrescritas globais, consolidar tokens e adicionar verificação automática de imports entre camadas.

Cada migração deve preservar URLs, chaves de armazenamento, dados locais e comportamento visível. O critério de saída é `npm run typecheck`, `npm run test:run`, `npm run build` e inspeção dos imports e do diff.
