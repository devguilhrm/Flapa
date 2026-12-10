# Frontend FLAPA - instrucoes locais

Este diretório contém o frontend React/TypeScript do repositório FLAPA. Backend e frontend são versionados na raiz; não inicialize outro Git nesta pasta. A execução e o build do frontend são próprios. A integração HTTP com o backend ainda está em evolução.

Antes de alterar um fluxo, leia seus consumidores e preserve o comportamento visual importado. Ao concluir mudancas execute npm run typecheck, npm run test:run e npm run build. Nao declare homologacao com API ou navegador apenas pelo build. Nao criar commits ou configurar remoto sem pedido.

As convencoes Java/Maven do diretorio pai dizem respeito ao backend; neste projeto valem as convencoes React/TypeScript abaixo. Documentacao e mensagens de negocio permanecem em portugues.

## Arquitetura do frontend

### Estado atual e destino

O frontend está em migração. `src/modules/` contém fluxos já organizados em camadas; `src/features/`, `src/services/`, `src/models/` e `src/data/` ainda contêm legado. As pastas globais de serviços foram agrupadas por assunto, mas parte delas ainda mistura regra, acesso a dados e estado. A simples mudança de pasta não conclui a migração. `src/controllers/` continha arquivos sem consumidores e não é uma camada do frontend React. Consulte [a análise do estado atual](docs/analise-arquitetura.md) para os desvios concretos e a ordem de migração.

| Evidência atual | Problema arquitetural | Próximo passo |
| --- | --- | --- |
| `features/checklists/components/lógica/useChecklist.ts`, `useExecucaoChecklist.ts` e `services/checklists/` | Hooks ainda dependem de serviços que concentram execução, rascunho e persistência | Migrar cada operação para `modules/checklists/`, com caso de uso e adaptador próprios |
| `features/home/homeDados.ts` | Leitura de várias fontes, armazenamento e cálculo dos indicadores no mesmo arquivo | Separar fontes, coordenação e cálculos puros antes de expandir a visão geral |
| `services/inspecoes/` e `services/equipamentos/cadastro.ts` | Serviços antigos e ponte para módulo novo ainda têm consumidores | Migrar consumidores por fluxo e remover as pontes após a última referência |
| `styles/global.css`, `sistema.css`, `refinamentos.css`, `temas.css` e `padrao-operacional.css` | Regras de páginas dependem da ordem de CSS global | Manter tokens globais e mover estilos de fluxo para `presentation/styles/` |
| `package.json` sem script de lint | Limites de import e estilo ainda dependem de revisão manual | Adicionar verificação automática após estabilizar os caminhos da migração |

Para código novo com regra e fluxo de dados, use `domain/`, `application/`, `infrastructure/` e `presentation/` dentro da funcionalidade. Crie somente arquivos e subpastas com responsabilidade real; um componente visual simples não precisa de quatro camadas.

```text
src/
  app/                          rotas, providers, layout e composição de dependências
    App.tsx
    composicao.ts               montagem dos casos de uso e adaptadores
    composicao/                 composição menor quando a entrada exigir
  modules/
    <area>/<funcionalidade>/
      domain/                   tipos do negócio, contratos, erros e regras puras
      application/              casos de uso nomeados pela operação
      infrastructure/           HTTP, armazenamento, mapeadores e dados de exemplo
        api/                    somente quando houver integração HTTP
      presentation/
        pages/                  página da rota
        components/             partes visuais exclusivas do fluxo
        hooks/                  estado e interação React
        styles/                 CSS do fluxo
      tests/                    regras, casos de uso e interação
  components/                   UI compartilhada entre fluxos, agrupada por função
  lib/                          mecanismo técnico compartilhado, como cliente HTTP
  styles/                       reset, tokens e estilos realmente globais
  test/                         configuração e utilidades gerais de teste
```

`<area>/<funcionalidade>` segue o vocabulário do produto, por exemplo `equipamentos/cadastro` ou `inspecoes/agenda`. Não crie uma pasta por botão, classe ou entidade do banco. Agrupe arquivos que mudam pela mesma razão. Quando o fluxo crescer, subdivida uma pasta por responsabilidade clara; não crie hierarquias para antecipar complexidade.

### Dependências e responsabilidades

| Local | Deve fazer | Não deve fazer |
| --- | --- | --- |
| `domain/` | Definir dados de negócio, invariantes, regras puras e contratos das dependências | Importar React, DOM, HTTP, armazenamento, `application/` ou `infrastructure/` |
| `application/` | Executar casos de uso, coordenar regras e receber contratos por parâmetro | Renderizar UI, acessar `fetch`/`localStorage`, importar adaptadores concretos ou decidir detalhes visuais |
| `infrastructure/` | Implementar contratos, adaptar DTOs da API, armazenamento local e fontes de exemplo | Conter JSX, estado React ou decidir regra de negócio |
| `presentation/pages/` | Compor tela, estados de carregamento, erro e navegação | Fazer persistência, validação de negócio ou acumular toda a interface em um arquivo |
| `presentation/components/` | Renderizar regiões coesas com props e eventos claros | Buscar dados por conta própria quando a decisão pertence ao caso de uso |
| `presentation/hooks/` | Coordenar estado de tela e chamar casos de uso | Virar serviço global, duplicar regras ou chamar HTTP/armazenamento diretamente |
| `app/` | Configurar rotas, providers e conectar adaptadores aos casos de uso | Virar depósito de regras, JSX de páginas ou consultas de negócio |

Fluxo de dependência: `presentation → application → domain` e `infrastructure → domain`. `app/composicao.ts` liga a implementação concreta ao contrato e entrega o caso de uso pronto à apresentação. A apresentação pode importar tipos e regras puras de domínio quando fizer sentido, mas decisões de negócio e persistência ficam no caso de uso. Um módulo não importa a infraestrutura privada de outro; integre pela aplicação, por contratos ou no ponto de composição. Evite imports cíclicos e exportações intermediárias que só escondem a origem de uma função.

O backend decide autorização e integridade definitiva. A validação no frontend orienta a pessoa usuária e dá retorno rápido; não substitui a validação da API.

### Onde colocar componentes, controllers, services e dados

- Um componente usado por uma única funcionalidade fica em `modules/<area>/<funcionalidade>/presentation/components/`. Só promova para `src/components/<grupo>/` quando houver reutilização real entre fluxos. Em `src/components/`, agrupe por função, como `navigation/`, `layout/`, `theme/` e `checklists/`. Um componente compartilhado não deve depender de regras de uma funcionalidade específica.
- No React, o handler de um botão fica no componente ou no hook; a operação de negócio fica em `application/`; a chamada HTTP ou gravação fica em `infrastructure/`. Não crie `controllers/` no frontend para delegar uma dessas responsabilidades.
- Não adicione serviços globais em `src/services/`. O nome `service` não define responsabilidade: regra pura pertence ao domínio, operação à aplicação e adaptador à infraestrutura. Ao migrar um serviço legado, mova o fluxo inteiro e seus consumidores; retire a ponte antiga quando nenhum import depender dela.
- Tipos de negócio ficam em `domain/dados.ts` ou em arquivo de domínio específico; contratos de dependência ficam em `domain/contratos.ts`. DTOs e conversões da API ficam em `infrastructure/api/`. Exemplos de produção ficam na infraestrutura da funcionalidade, não em `data/` global por conveniência.
- `src/lib/` guarda apenas mecanismos transversais sem regra de negócio, como o cliente HTTP. `src/app/` guarda composição e shell. Não coloque lógica de uma funcionalidade nessas pastas para encurtar imports.

### Arquivos, TSX, CSS e código limpo

- Use `.tsx` para componentes React: o HTML da interface é JSX dentro do TSX. Não crie HTML paralelo para a mesma tela. Use `.ts` para regras, casos de uso, adaptadores e hooks sem JSX. Mantenha CSS em `.css` dentro de `presentation/styles/` ou, para UI compartilhada, junto do grupo compartilhado. Não embuta `<style>` no TSX nem misture blocos grandes de CSS em strings JavaScript. Estilo inline só quando um valor dinâmico não puder ser expresso com classe ou variável CSS.
- Uma página compõe seções; um componente representa uma região visual coesa; um hook organiza interação; uma função de domínio representa uma regra; um caso de uso representa uma operação. Extraia quando houver mudança de responsabilidade ou repetição real. Não divida funções ou arquivos apenas por tamanho, nem crie wrappers e métodos que só repassam parâmetros sem acrescentar significado.
- Dê nomes que revelem a intenção: componentes em `PascalCase.tsx`, hooks `useNome.ts`, casos de uso por verbo e objeto (`consultar.ts`, `agendar.ts` quando a pasta já dá o contexto) e adaptadores pela fonte (`repositorio-local.ts`, `repositorio-http.ts`). Mantenha nomes em português coerentes com o módulo. Use `import type` para dependências apenas de tipo.
- Prefira funções pequenas com entradas e saídas explícitas, retornos antecipados quando simplificarem o fluxo e tipos precisos. Evite `any`, coerções para silenciar o TypeScript, estados duplicados deriváveis, `useEffect` para cálculos puros, `useMemo`/`useCallback` sem necessidade medida e abstrações prematuras. Trate erros na fronteira correta e mostre falhas de persistência relevantes na interface; não engula exceções por conveniência.
- Comentários explicam **por que** uma regra, limitação ou decisão existe. Código claro dispensa comentários que narram cada linha. Documente contratos não óbvios, chaves de armazenamento estáveis, decisões de compatibilidade e efeitos externos. Atualize ou remova comentários quando mudar o comportamento.
- CSS global contém tokens, reset e regras comuns. Estilos de página ficam no módulo dono, com classes de escopo reconhecível. Agrupe por região ou componente quando melhorar a leitura; evite um arquivo enorme e também um arquivo por seletor. Preserve contraste, foco, responsividade e movimento reduzido. Revise a ordem dos imports CSS para evitar sobrescritas acidentais.

### Migração e revisão

1. Identifique o fluxo completo, consumidores, URLs, chaves de armazenamento e comportamento observável antes de mover arquivos.
2. Separe regras puras, contratos, casos de uso, adaptadores e UI; conecte tudo em `app/composicao.ts` ou em composição menor quando houver motivo de carregamento. Atualize imports e testes na mesma mudança.
3. Remova caminhos e fachadas legados apenas quando não houver consumidores. Não deixe duas implementações da mesma regra nem duas fontes de verdade. Preserve compatibilidade de dados locais e da API.
4. Teste regras com entradas e saídas, casos de uso com dependências controladas e interações relevantes da tela. Evite testes que só repetem a implementação. Verifique sintaxe e tipos com `npm run typecheck`, execute `npm run test:run` e confirme o build com `npm run build`.
5. Revise a árvore e os imports: nenhum JSX ou armazenamento em `domain/` e `application/`, nenhuma regra duplicada em `presentation/`, nenhum serviço global novo e nenhuma dependência circular. Relate qualquer legado que permaneça para não confundir estado atual com padrão aprovado.

## Design da interface

Para criar ou revisar páginas e componentes visuais, leia [DESIGN.md](DESIGN.md). Ele define a direção de UX e UI baseada na Visão geral, Design Taste, dashboard-designer, princípios da Apple, responsividade e Transitions.dev. Os detalhes existentes da agenda e das conclusões estão em [docs/padrao-cards-operacionais.md](docs/padrao-cards-operacionais.md). Preserve os limites de camadas acima também no código visual.
