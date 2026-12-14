# Guia de design e movimento do frontend

Este guia reúne as referências solicitadas para o frontend React/TypeScript. As instruções de UX e UI vigentes estão em [frontend/DESIGN.md](../DESIGN.md). As skills ficam em `.agents/skills/`. Use a técnica adequada ao objetivo da tela; a presença de uma skill não exige aplicar todos os efeitos em cada página. O projeto já usa Anime.js, então a escolha de outra biblioteca deve ter uma necessidade concreta.

| Referência | Aplicação no projeto | Skills |
| --- | --- | --- |
| [React Bits](https://github.com/DavidHDev/react-bits) | Componentes, textos e fundos animados como peças editáveis de React | `react-bits-design` |
| [Canvas UI](https://github.com/DavidHDev/canvas-ui) | Efeitos de canvas sobre HTML interativo, com alternativa funcional sem GPU | `canvas-ui-design` |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | Direção visual, hierarquia, conteúdo real e revisão no navegador | `design-taste-frontend` |
| [Transitions.dev](https://github.com/Jakubantalik/transitions.dev) | Transições de componentes, escala de duração, distância, easing e refinamento | `transitions-dev`, `transitions-polish`, `transitions-ui-generation`, `transitions-agent` |
| [GSAP Skills](https://github.com/greensock/gsap-skills) | Sequenciamento, controle, scroll, React, plugins, utilitários e desempenho | `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-react`, `gsap-plugins`, `gsap-utils`, `gsap-performance`, `gsap-frameworks` |
| [img2threejs](https://github.com/img2threejs/img2threejs) | Reconstrução procedural em Three.js a partir de imagem, quando houver demanda por objeto 3D | `img2threejs` |
| [Motion Design Skill](https://github.com/lottiefiles/motion-design-skill) | Intenção, ritmo, easing, coreografia e estados de resposta | `motion-design` |

## Aplicação

### Seletores e Accordion

Checklist, filtros, Radar, Equipamentos e Ordens de serviço compartilham os tokens `--acc-expand`, `--acc-collapse` e `--acc-chevron` de 250 ms e `--acc-ease`, definidos em `styles/transicoes.css`. A skill local `transitions-dev/21-accordion.md` orienta o padrão. `SetaAccordion` centraliza o SVG e a inversão vertical para os seletores personalizados, os detalhes recolhíveis e o botão Recolher/Expandir agenda.

O seletor de equipamento do checklist usa o painel Accordion com grid de 0fr/1fr, mantendo o conteúdo fechado com `inert` e `aria-hidden`. O picker de `<select>` e o menu sobreposto do GlideSelect recebem a revelação vertical por recorte, sem deslocar o formulário. A lista nativa preserva seleção, teclado, validação e serialização. A personalização nativa exige `appearance: base-select` e `::picker(select)`; onde não há suporte, o navegador mantém o seletor padrão. Não restringir o efeito a ponteiros de mouse quando o navegador suporta a personalização. Movimento reduzido desativa as transições da lista e da seta.

### Sistema visual operacional

O [guia de cards operacionais e analíticos](padrao-cards-operacionais.md) documenta a aplicação passo a passo de **Inspeções de hoje** e **Conclusões por dia**, com paleta, hierarquia, receitas de movimento, regras de dados e critérios de aceite para novos módulos.

O refinamento de campo está em `styles/refinamentos.css`, com regras também registradas no `AGENTS.md`. Cards de conteúdo usam fundo branco com transparência discreta, blur de 12 px, borda e sombra difusa. Os cantos usam 4 px e os resumos têm largura limitada. Os quatro indicadores principais da home usam cor sólida e texto branco, com proporção próxima de quadrada. O hover de mouse aproxima em 1,012 e eleva 3 px. Formulários não mudam de escala enquanto são editados.

`FormularioChecklist.tsx` compartilha a apresentação da inspeção de campo nos dois checklists existentes. Os contratos de dados e de salvamento continuam separados. `AbasDeslizantes.tsx` implementa a receita [Tabs sliding](https://transitions.dev/detail.html?t=tabs-sliding), com indicador medido em duas dimensões e quebra em linhas. `CardResize.tsx` adapta [Card resize](https://transitions.dev/detail.html?t=card-resize) para altura natural medida com ResizeObserver. Os tokens estão em `styles/transicoes.css` e respeitam movimento reduzido.

O BranchedMenu foi adaptado da fonte do React Bits fornecida pelo usuário, com links nativos do React Router, seleção pela rota e ramos com `aria-expanded`, `inert` e controle de foco. O recuo varia de 32 px para 20 px no celular. Dependências de ícones: `@hugeicons/react` e `@hugeicons/core-free-icons`, importando somente o ícone utilizado.

Os gráficos da home seguem a orientação de dashboard-designer para hierarquia, cor consistente e consulta dos registros. Anime.js desenha os gráficos que usam o hook compartilhado ao entrarem na área visível, com alternativa para movimento reduzido. Agenda e conclusões não oferecem reprodução manual. A visualização Conclusões mantém uma coluna por dia. Análise geral e Não conformidades agrupam os dados em períodos maiores. [Skill dashboard-designer](https://github.com/nickcrew/claude-cortex/blob/main/skills/dashboard-designer/SKILL.md)

A aplicação usa CSS e componentes React existentes para aproximação, continuidade e redimensionamento, Anime.js para desenhar gráficos e Motion para o gesto de deslizar na agenda. A confirmação de salvamento usa spinner e shimmer durante um estado breve. [Motion Framer](https://github.com/freshtechbro/claudedesignskills/blob/main/.claude/skills/motion-framer/SKILL.md)

O estilo comum fica em `frontend/src/styles/sistema.css`: Inter, azul FLAPA, superfícies claras, painéis e controles com raio de 4 px. O tema escuro usa os mesmos tokens sem alterar o significado de criticidade e situação.

O modo claro completo usa menu e cabeçalho brancos com fundo geral levemente acinzentado. Os tokens de navegação ficam em `styles/temas.css`. O controle do cabeçalho e as configurações compartilham TemaProvider, com preferência salva em `flapa-tema-escuro` e sincronização entre abas.

Use `frontend/src/components/Icone.tsx` para ícones em traço e `frontend/src/components/layout/SecaoDados.tsx` para seções com título, descrição, ação e conteúdo. Ícones de equipamentos seguem a categoria cadastrada. Em tabelas, criticidade e estágio do tratamento são colunas separadas; ausência de prazo aparece como “Sem prazo”. A seção de últimas ocorrências compartilha os registros com a tela de tratamento.

A inspeção de campo usa o layout administrativo a partir de 901 px, com etapas informativas e formulário amplo. Abaixo disso mantém a experiência de campo em tela inteira. As ações existentes continuam responsáveis pela navegação e pelas validações. Dados locais e exemplos continuam identificados; cadastro ativo e conclusão de ocorrência não indicam liberação operacional.

1. Defina a tarefa do usuário e a hierarquia de informação antes dos efeitos. Em inspeções, equipamentos e checklists, dados, ações e estados precisam continuar legíveis e rápidos de operar.
2. Escolha uma linguagem visual coerente: tipografia, espaçamento, cor, fotografia ou ilustração e componentes reais. Verifique o resultado em tamanhos de tela e estados de conteúdo diferentes.
3. Dê função ao movimento: indicar causa e efeito, orientar atenção, confirmar ação ou esclarecer uma transição de estado. Ajuste duração, distância e easing ao elemento; use sequência e stagger apenas quando houver ordem de leitura.
4. Para transições simples, prefira CSS ou o Anime.js já instalado. Considere GSAP para timelines, controle reversível ou animação de scroll complexa. Em React, isole alvos e limpe efeitos no desmontar.
5. Use React Bits e Canvas UI por componente, preservando HTML semântico, teclado, foco e contraste. Efeitos contínuos, canvas e WebGL devem ter custo medido e fallback funcional.
6. Trate 3D e efeitos de geração como momentos específicos. Para modelos feitos a partir de imagens, siga as etapas e verificações do `img2threejs` antes de incorporar o resultado à interface.
7. Respeite `prefers-reduced-motion`, teste o fluxo sem animação e confira visualmente a implementação em navegador. Atualize a especificação OpenSpec quando a interação alterar comportamento público.

As skills de terceiros trazem exemplos e regras próprias; siga as licenças incluídas em cada pacote. Este guia resume como selecionar as técnicas no FLAPA e não substitui os arquivos originais das skills.

Os scripts de verificação do Taste Skill exigem Node 22 ou superior e navegador Chromium. O frontend atualmente declara Node 18.18 ou superior; portanto, ler a skill não exige mudança de runtime, mas executar esses scripts requer um Node compatível em ambiente separado.

## Origem dos arquivos instalados

As skills de terceiros foram copiadas dos repositórios indicados, nos seguintes commits: Taste Skill `f6b76575f949707b4e3c37cd86cb44b0b98643e8`, Transitions.dev `738de6da39c042fd71ae10c8d819b42630880a29`, GSAP Skills `aed9cfd3277740755f6bfc1155c7aa645403b760`, img2threejs `0c0c49bc168e648dbaf9c8c080474de0b3a941b6` e Motion Design Skill `d77a9fc8cb371cab1ba5420df5bfd232cd14c9bb`. Os cabeçalhos de quatro skills foram ajustados para o formato aceito pelo Codex; o conteúdo de orientação permanece do upstream. As licenças estão em `docs/licencas-skills/` e, quando fornecidas dentro da própria skill, junto aos arquivos instalados.
