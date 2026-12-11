# Frontend FLAPA

Frontend do repositório FLAPA, versionado junto ao backend na branch `feature-003`. Instalação, build e execução são próprios desta pasta. O Git fica na raiz do FLAPA.

Aplicação React 19, TypeScript e Vite 6. A interface funciona com dados locais e demonstrativos; chamadas HTTP usam `/api/v1/` quando o fluxo está integrado ao backend.

## Executar

Na pasta `frontend/`:

```text
npm ci
npm run dev
```

Abra `http://127.0.0.1:5173`. Para verificar alterações:

```text
npm run typecheck
npm run lint
npm run test:run
npm run build
```

O proxy de desenvolvimento encaminha `/api` para `http://127.0.0.1:8000`. Em preview ou produção, o servidor também precisa encaminhar `/api/` ao backend configurado. Não coloque segredos em variáveis `VITE_*`: elas ficam públicas no navegador.

O estado da limpeza, a correspondência com a arquitetura do backend e as pendências estão em [revisão de código](docs/revisao-codigo-feature-003.md). Use `npm run format` para aplicar a formatação e `npm run lint` para verificar a formatação e as fronteiras de domínio/aplicação.

O trabalho restante está dividido em [66 tarefas de refatoração](../specs/frontend-refactoring/tasks.md), com [especificação](../specs/frontend-refactoring/spec.md), [sequência de execução](../specs/frontend-refactoring/plan.md) e gate de commits somente depois da implementação e validação previstas.

## Onde encontrar o código

```text
src/
  app/                         rotas, layout e composição das dependências
    composicao/                 composição leve usada pelo layout
  modules/
    equipamentos/cadastro/
      domain/                  tipo, contrato e regras puras
      application/             operações do cadastro
      infrastructure/          localStorage, exemplos e histórico
      presentation/
        pages/                 página da rota
        components/            lista, detalhe e formulário
        hooks/                 estado e interação React
        styles/                CSS por região da página
      tests/                   regras, caso de uso e interface
    configuracoes/preferencias/ preferências locais e interface de configuração
    indicadores/               histórico, panorama e conclusões
    inspecoes/agenda/          consulta e agendamento
    inspecoes/campo/           fluxo local de inspeção de campo
  features/                    fluxos legados ainda em migração
  services/                    serviços legados agrupados por fluxo
    checklists/                modelos, execução e testes do serviço
    inspecoes/                 inspeções e ocorrências
    equipamentos/              ponte para o cadastro modular
  models/, data/               tipos e exemplos legados ainda em migração
  components/                  interface compartilhada
    checklists/                formulário e alternador de armazenamento
    navigation/                abas e menu ramificado
    layout/                    cards e conteúdo recolhível
    theme/                     alternador de tema
    hooks/                     animação de gráficos
    Icone.tsx                  ícones de equipamentos e ações
  styles/                      tokens e estilos globais
  lib/api.ts                   cliente HTTP compartilhado
```

Leia [AGENTS.md](AGENTS.md) antes de criar ou ampliar um fluxo. Essa é a fonte única do padrão de organização, camadas, código limpo e revisão. O HTML da interface é JSX em arquivos `.tsx`, como é próprio do React.

Para novas telas e revisões visuais, siga [DESIGN.md](DESIGN.md). A Visão geral orienta hierarquia, leitura de dados, uso em desktop e tablet, acessibilidade e movimento.

O cadastro de equipamentos usa `localStorage` na chave `flapa-equipamentos-v1`. A agenda e outros fluxos também guardam registros no dispositivo; consulte cada módulo para suas chaves e regras. O histórico registra observações do cadastro e das inspeções locais. A persistência local não sincroniza automaticamente com o backend.

## Estado da arquitetura

A [análise do frontend](docs/analise-arquitetura.md) registra os desvios encontrados, a migração já feita e a ordem sugerida para os demais fluxos. Os caminhos em `features/` e os serviços globais são legado, não modelos para código novo.
