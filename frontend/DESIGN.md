# Instruções de design do frontend FLAPA

Este é o padrão de UX e UI para novas telas e revisões do frontend. Vale para desktop, tablet e celular; a prioridade de uso é desktop e tablet, sem perder as ações de campo no celular. A [arquitetura e o código](AGENTS.md) continuam em `AGENTS.md`. O [guia de referências](docs/guia-design-frontend.md) e o [padrão dos cards operacionais](docs/padrao-cards-operacionais.md) detalham implementações existentes.

## Direção de design

**Design Taste é a referência principal de julgamento visual.** Comece pela tarefa real, escreva textos curtos e específicos, mostre dados e componentes do próprio produto, alinhe bordas e mantenha um sistema visual coerente. Revise a tela no navegador com conteúdo realista antes de considerá-la pronta. A skill foi concebida para sites de apresentação; suas regras de hero, fotografia, uma seção por tela, cenas e efeitos especiais não se aplicam automaticamente a um painel operacional. Preserve a densidade necessária para consultar e agir sobre inspeções. Skill local Design Taste (referencia visual; pacote externo nao incluido).

A Visão geral é a referência de hierarquia do produto: cabeçalho e navegação, **Inspeções de hoje** com ação principal, **Conclusões por dia**, indicadores de pendências, registros prioritários, panorama e histórico. Uma nova tela pode ter outra ordem quando a tarefa exigir, mas deve deixar claro o que aconteceu, o que precisa de atenção e qual é o próximo passo. Consulte [PaginaHome.tsx](src/modules/indicadores/visao-geral/presentation/pages/PaginaHome.tsx), [CardAgenda.tsx](src/modules/inspecoes/agenda/presentation/components/CardAgenda.tsx) e [PainelConclusoes.tsx](src/modules/indicadores/conclusoes/presentation/components/PainelConclusoes.tsx).

### Inspeção de campo

O fluxo de campo tem cinco etapas visíveis durante o preenchimento: equipamento, preparação, checklist, revisão e conclusão. Registrar uma ocorrência é uma edição contextual de um item não conforme e mantém o checklist como etapa ativa. A página coordena estado, navegação e persistência; `presentation/components/` contém as regiões de seleção e preparo, checklist e etapas finais. O CSS do módulo separa estrutura do fluxo, composição das etapas, controles do checklist e conclusão. Não acrescente regras desse fluxo aos estilos globais.

No desktop, o seletor combina contexto do inventário e lista de equipamentos; preparo e ocorrência mantêm identificação à esquerda e formulário à direita; checklist mostra progresso e grupos antes dos itens; revisão destaca totais, pendências e confirmação. A conclusão retira o cabeçalho e a navegação de etapas, mostra sucesso, comprovante local e situação de envio numa coluna limitada a 640 px. Seus cards de 18 a 24 px de raio são uma exceção específica ao raio geral de 4 px. No celular, cada região empilha em uma área rolável própria, com ações sempre visíveis. As abas quebram em duas colunas quando necessário e mantêm o indicador deslizante. Um grupo do checklist não pode encolher a ponto de ocultar seus itens.

O fluxo distingue claramente **salvo neste dispositivo**, **aguardando envio** e **validado**. Não anuncie recebimento, sincronização ou autorização de operação antes da operação real. Campos, respostas e botões têm rótulos, foco visível e área de toque de pelo menos 44 px. Os estados de conformidade usam texto além de cor; o modo escuro precisa de contraste próprio para ícones e números. Preserve as regras e a chave de armazenamento existentes em `application/`, `domain/` e `infrastructure/` ao revisar apenas a apresentação.

Antes de desenhar ou alterar uma tela, registre: pessoa usuária, decisão que ela precisa tomar, ação principal, fonte e recorte dos dados, estados vazio/carregando/erro/sucesso e o espaço disponível. A posição, tamanho, cor e detalhe visual seguem essa prioridade, sem criar decoração que concorra com a operação.

## Hierarquia visual e sistema FLAPA

- Use Inter Variable e os tokens existentes em [sistema.css](src/styles/sistema.css), [temas.css](src/styles/temas.css) e [transicoes.css](src/styles/transicoes.css). Não invente uma paleta local para cada tela. Cores de estado mantêm o mesmo significado em listagem, indicador, gráfico e detalhe.
- Alinhe cabeçalhos, filtros, cards e listas nas mesmas bordas. Mantenha espaçamento consistente e respiro suficiente para separar assuntos; densidade compacta não significa texto comprimido. Destaque título, ação primária, métrica principal e contexto de período nessa ordem.
- Use superfície branca com glass discreto, borda e sombra difusa; forneça fundo sólido legível quando `backdrop-filter` não existir. O raio comum é 4 px. Exceções existentes têm função própria: o card principal da agenda usa 24 px, seus resumos e registros usam 12 a 16 px. Não transforme essas exceções em padrão de toda a aplicação.
- Os indicadores principais da Visão geral têm preenchimento sólido vermelho, âmbar, azul e petróleo, com texto branco. Verifique o contraste dos rótulos pequenos em ambos os temas antes de repetir essas cores. Cor nunca é a única forma de distinguir criticidade, estado ou série.
- Use `Icone.tsx` para ações e equipamentos; combine ícone com rótulo quando a ação puder ser ambígua. Não coloque ícones em `option` nativa. Prefira conteúdo do produto a fotos genéricas, ilustrações decorativas, shaders ou efeitos que não esclareçam a tarefa.
- Escreva títulos que indiquem assunto e recorte, rótulos de ação com verbo claro e mensagens que expliquem o resultado. Dados locais, demonstrativos e recebidos da API precisam ser identificáveis quando essa origem muda a decisão. Evite avisos repetidos de protótipo.

## Composição das páginas operacionais

Equipamentos possui uma exceção local solicitada no remake: cabeçalho compacto sem banner, consulta central e classes `equip-*` em `modules/equipamentos/cadastro/presentation/styles/`. Os painéis usam 20 px, resumos 16 px, controles 12 px e diálogo 24 px. Azul e petróleo acompanham a Home; inativos usam neutro. O detalhe fica ao lado em tela ampla e antes da lista em largura estreita. Cadastro e edição usam diálogo nativo com foco, Escape e retorno ao acionador. Essa escala não altera os raios dos outros módulos.

Os critérios de Equipamentos ficam no popup Filtros, incluindo situação, identificação, modelo e setor/frente. Alterações são rascunho até Aplicar filtros; chips permitem remover critérios. Abaixo de 600 px, esse popup ocupa toda a tela, com largura/altura de viewport e safe-area; no tablet/desktop mantém margens e cantos. Cabeçalho e ações ficam disponíveis enquanto o corpo rola. A scrollbar nativa segue a referência visual enviada: trilho fino, contínuo e cinza-claro, controle cinza alongado em cápsula, sem gradiente, sombra ou setas. O tema escuro usa tons próprios com contraste, mantendo alternativa de CSS padrão e suporte a alto contraste. A região Campos dos filtros recebe foco para rolagem por teclado; no mobile, a barra fica em uma faixa lateral de 20 px, irmã da área rolável, com controle vertical sincronizado ao scrollTop. A scrollbar interna fica oculta e o gesto na barra usa touch-action: none para não disputar com a rolagem por toque dos campos. A barra fica junto aos campos em todas as larguras, sem o afastamento temporário de teste. Usa role scrollbar, captura do ponteiro, posição vertical limitada ao trilho e controle por setas, PageUp/PageDown e Home/End. O controle não usa range nativo para evitar disputa de posição durante arrastes laterais. O trilho cinza usa 20 px de largura e margens verticais de 20 px; a altura do controle acompanha a proporção entre área visível e conteúdo, reduzida em 20 px em relação ao tamanho proporcional original (mínimo de 36 px quando houver espaço). A scrollbar interna fica oculta.

Aplicar filtros exige ao menos um critério do popup; a busca externa não conta. Sem seleção, aparece “Selecione pelo menos um filtro para aplicar.” abaixo do botão. O botão usa Error state shake, permanece vermelho por mais 2 segundos após o tremor e retorna ao azul com Success check no ícone, mantendo o rótulo Aplicar filtros e sem anunciar aplicação. A mensagem permanece até selecionar um critério. Novas tentativas reiniciam o prazo e selecionar cancela o feedback pendente. Movimento reduzido conserva texto e cores, sem tremor ou movimento do check. Limpar filtros zera apenas o rascunho; os chips da lista permitem remover critérios já aplicados.

`FiltrosEquipamentos` oferece a prop opcional `icones`, com encaixes `identificacao`, `caracteristicas`, `localizacao`, `periodo` e `categoria`. Cada encaixe aceita SVG como ReactNode e mantém ícone padrão quando não configurado. Os ícones decorativos ficam fora do nome acessível e têm dimensões limitadas; nenhuma option nativa recebe SVG.

O popup, o CSS, os metadados visuais e `imagens/` ficam em `src/modules/equipamentos/cadastro/presentation/components/filtros/`. A página ativa importa diretamente esses arquivos. As regras e a consulta permanecem em `domain/` e `application/` da mesma capacidade; não há árvore produtiva paralela em `src/features/`.

O período do popup abre o Calendário da frota, em `modules/equipamentos/historico/`, com mês, semana, ano, seleção de dia e resumo do intervalo. Os filtros cadastrais também se aplicam aos eventos históricos. Primeiro registro observado não equivale a inclusão confirmada; dados demonstrativos têm rótulo. Oficina e dias em manutenção permanecem aguardando integração por decisão da pessoa usuária, sem inferir manutenção a partir de inatividade. No ano, os minicalendários são informativos e o nome do mês abre a grade diária; em 320 px, a grade diária pode rolar internamente para preservar alvos de toque.

A ficha mostra Entrada na frota / empresa. Os cadastros existentes sem data recebem, uma única vez, datas aleatórias autorizadas entre 01/06/2025 e 01/06/2026, com o rótulo Data demonstrativa. Essas datas não substituem `criadoEm` e não geram eventos operacionais fictícios.

As rotas Equipamentos, Configurações, Inspeções e os dois checklists usam `CabecalhoOperacional` com contexto, título, descrição, origem dos dados e ação principal. O contêiner `.pagina-operacional` limita a largura de leitura, alinha as seções e aplica a mesma escala de espaçamento. A Visão geral conserva composição própria. A Inspeção de campo usa o mesmo contraste e tokens FLAPA no fluxo por etapas, com cabeçalho e ações adequados ao preenchimento.

Cada página responde por sua grade, resumos e estados em um CSS próximo à apresentação. `ChecklistPagina.css` contém o formulário e `ChecklistWorkspace.css` contém a composição dos dois checklists. Evite regras de uma página em `styles/sistema.css`, `styles/refinamentos.css` ou `styles/padrao-operacional.css`; nesses arquivos ficam tokens e padrões compartilhados. Não crie uma camada final de sobrescritas para corrigir outra camada: remova a regra obsoleta e mantenha uma fonte clara para cada decisão visual.

Nos resumos, mantenha valores e rótulos legíveis nas superfícies sólidas. Distribua todos os cartões em uma grade que preencha a linha disponível, sem deixar o último registro isolado por uma regra de coluna. Metadados e progresso acompanham a área de trabalho, e a ação de salvar permanece disponível com foco e toque.

## Dashboard e visualização de dados

Use a [skill Dashboard Designer](https://github.com/nickcrew/claude-cortex/blob/main/skills/dashboard-designer/SKILL.md) para escolher métricas a partir da decisão da pessoa usuária. Mostre poucos indicadores principais por região; gráficos explicam tendência, distribuição ou comparação, e a lista permite investigar os registros que produziram o número. A Visão geral já tem hierarquia própria: não reordene seus blocos para seguir um template genérico de dashboard.

Para cada métrica ou gráfico, defina unidade, período, frente, fonte, regra de agregação, atualização e significado de zero, ausência e indisponibilidade. Indique o recorte ativo perto do dado. Compare com meta ou período anterior **quando existir dado confiável**; não fabrique benchmark. Use eixos, legenda, valores e nomes acessíveis. Permita consulta por clique, toque e teclado; o filtro visual deve afetar a lista correspondente sem alterar indevidamente o total do período. Limite séries densas e use rolagem apenas dentro do gráfico quando ela preservar a leitura.

## Experiência desktop e tablet inspirada na Apple

Adapte os princípios das [Human Interface Guidelines: layout](https://developer.apple.com/design/human-interface-guidelines/layout.md), [macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos.md), [iPadOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ipados.md) e [sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars.md) ao navegador:

- Ordene o conteúdo por importância na direção de leitura, alinhe itens relacionados e use revelação progressiva para detalhes. Mantenha a ação principal próxima do conteúdo que ela altera. Evite modal de tela inteira quando a edição pode acontecer no contexto do card.
- No desktop, aproveite largura para comparação e consulta simultâneas, com densidade confortável. Teclado, foco visível e ponteiro são formas principais de operação. O menu lateral deve mostrar localização e hierarquia com rótulos claros; ramos recolhem por teclado.
- No tablet, considere rotação, janela dividida e barra lateral aberta. Meça a **largura do conteúdo**, não apenas a largura da tela. A mesma tela deve continuar utilizável com toque, teclado físico e ponteiro. Mudanças de largura não podem esconder a ação essencial.
- Mantenha ações visíveis. Hover pode acrescentar feedback, nunca ser o único meio de descobrir Editar, Remover ou Consultar. Preserve foco após abrir, fechar, salvar ou cancelar um painel; use `inert` no conteúdo inativo.

O FLAPA é uma aplicação web: aplique princípios de clareza, consistência e continuidade, sem copiar a aparência do sistema operacional, materiais nativos ou padrões de navegação que conflitem com o produto.

## Layout responsivo

Siga a skill responsive-design (referencia visual; pacote externo nao incluido). Comece pela largura mínima de 320 px e amplie com Grid/Flex, `minmax()`, `clamp()` e `min-width: 0`. Escolha breakpoints quando o conteúdo deixar de caber, usando 640, 768, 1024, 1280 e 1536 px como pontos de inspeção, além da regra específica da agenda a partir de 1000 px. Teste 320, 390, 768, 1024, 1280 e 1440 px com a barra lateral aberta quando houver espaço.

Em desktop, resumos e consultas podem ocupar colunas, desde que o texto não fique estreito. Em tablet, reduza colunas ou empilhe sem perder a relação entre filtro, gráfico e registros. Em celular, empilhe registros, permita quebra de abas e substitua tabelas por cartões quando isso melhorar a leitura. Evite rolagem horizontal do documento; uma série longa pode ter rolagem interna identificável. Controles de toque e ações isoladas têm pelo menos 44 × 44 px. Verifique textos longos, zoom de texto, teclado virtual e temas claro/escuro.

## Movimento e feedback

O movimento deve explicar causa e efeito, mudança de estado ou confirmação. Use os tokens existentes antes de criar valores locais. Para interações simples, use CSS; para desenho de gráficos, Anime.js já instalado; para gesto da agenda, preserve Motion. Limpe observadores, timers e animações no desmontar. Sob `prefers-reduced-motion`, a informação final permanece visível e nenhuma ação depende da animação.

| Situação | Receita de Transitions.dev no projeto | Critério |
| --- | --- | --- |
| Troca de abas e filtros | Tabs sliding (referencia visual; pacote externo nao incluido) em `AbasDeslizantes` | Indicador, foco e teclado; área de toque de 44 px |
| Mudança de altura do card | Card resize (referencia visual; pacote externo nao incluido) em `CardResize` | Medir conteúdo e preservar legibilidade durante a troca |
| Lista para edição | Page side-by-side (referencia visual; pacote externo nao incluido) | Continuidade espacial, `inert` e foco de entrada/retorno |
| Detalhe recolhível | Accordion expand (referencia visual; pacote externo nao incluido) em `Recolhivel` | Teclado, Escape e conteúdo fechado fora do foco |
| Confirmação ou aviso | Success check (referencia visual; pacote externo nao incluido) e Toast (referencia visual; pacote externo nao incluido) | Anunciar sucesso só depois da persistência; oferecer Desfazer se houver reversão |

Leia transitions-dev (referencia visual; pacote externo nao incluido) para escolher receita por elemento e intenção e transitions-polish (referencia visual; pacote externo nao incluido) para ajustar duração, distância, escala e easing. A escala visual deve ser discreta: no hover por mouse, elevação pequena e aproximação de no máximo 1,015; desative ambas com movimento reduzido. Não acrescente animação só porque existe uma receita.

Use transitions-agent (referencia visual; pacote externo nao incluido) como auditoria de movimento quando houver revisão desse aspecto. O scan ajuda a localizar valores literais, hover inconsistente e componentes fora da receita; confirme o achado no navegador. Não aplique correções automáticas sem a escolha exigida pela própria skill.

Use transitions-ui-generation (referencia visual; pacote externo nao incluido) apenas quando a funcionalidade **realmente gerar interface ou conteúdo por agente** ou quando houver demonstração explícita dessa geração. O FLAPA não deve simular geração em cada carregamento, card ou troca de rota. Para carregamento comum, use estado e skeleton simples com anúncio acessível.

## Referência dos fluxos atuais

O [guia dos cards operacionais](docs/padrao-cards-operacionais.md) documenta os detalhes de Inspeções de hoje e Conclusões por dia, incluindo filtros, hierarquia, estados, gráficos, edição, movimento e exceções de raio. Consulte-o antes de copiar uma solução para outro módulo. Para checklists, use o formulário da inspeção de campo como referência de campos, validação visível e ações acessíveis.

## Revisão conjunta de UX, UI e frontend

1. Defina a tarefa e o critério observável com a pessoa usuária; confirme que a primeira leitura mostra a ação e o dado mais importantes.
2. Desenhe estados com dados reais ou plausíveis: normal, vazio, erro, carregando, sucesso, texto longo, filtro sem resultado e armazenamento indisponível. Confira se a origem dos dados e a consequência de salvar estão claras.
3. Inspecione desktop e tablet com mouse, teclado e toque. Percorra Tab, setas, Enter, Espaço e Escape; verifique foco, rótulos, contraste, áreas de toque, zoom e ausência de rolagem horizontal.
4. Compare os temas claro e escuro, movimento normal e reduzido, barra lateral aberta e recolhida. Confirme que gráficos e listas compartilham recorte e que feedback de sucesso corresponde a uma operação concluída.
5. Revise no navegador e registre o que foi observado; não declare verificação visual realizada com base apenas em código ou build. Execute os comandos do `AGENTS.md` para sintaxe, testes e build quando houver alteração de implementação.

Os resumos de Equipamentos contam de zero ao total em 550 ms com desaceleração cúbica, seguindo os indicadores da Home. No hover com mouse e movimento permitido, elevam 3 px e usam escala 1,012 em 250 ms. Movimento reduzido mostra os totais imediatamente e desativa esses efeitos.

Os popups de cadastro e filtros de Equipamentos usam Modal open/close (escala .96, entrada 450 ms e saída 300 ms), conservando o diálogo montado durante a saída. Aplicar filtros mostra processamento local por 250 ms e Success check após atualizar os critérios, por 600 ms, antes de fechar. O conteúdo fica inert nessa etapa; timers são limpos no desmontar e movimento reduzido elimina animações.

Os botões de fechar dos popups de cadastro e filtros mantêm sempre o ícone X. Com mouse, o hover gira o X em 180 graus durante 250 ms; movimento reduzido desativa a rotação.

Na consulta de Equipamentos, a busca usa raio de 24 px, o seletor Frota/Calendário 28 px com opções e indicador de 22 px, e Consultar usa 22 px. Esses controles recebem sombra discreta e elevação de 3 px no hover com mouse ou durante o toque em ponteiro coarse. O seletor sobe como um conjunto para manter o indicador alinhado. Movimento reduzido desativa o deslocamento e as transições; foco e seleção continuam visíveis.

O foco da busca de Equipamentos fica somente na cápsula, com contorno de 2 px alinhado à borda; o input interno permanece transparente e sem contorno próprio. O tema escuro de Equipamentos usa as superfícies e bordas compartilhadas com a Home e a paleta de leitura do Radar de métricas: superfície suave #1b2b3a, texto #edf4fb, texto secundário #b4c6d8 e foco #9bc9ed. Busca, filtros, ficha e formulários herdam esses tokens da página; os resumos mantêm azul e petróleo saturados, como nas referências.

Os registros da lista de Equipamentos seguem o relevo dos cards da agenda: superfície com azul suave, borda azul, luz interna e sombras em camadas. O bloco de categoria tem 58 px, azul em gradiente e ícone branco. Hover no desktop e pressão no toque elevam o registro 2 px, apenas com movimento permitido. A seleção usa borda e faixa azul interna; os selos Ativo/Inativo preservam suas cores de situação. O espaçamento da área rolável acomoda as sombras.

Na identificação dos registros de Equipamentos, placas são compostas com elementos HTML e geometrias CSS: contorno, faixa azul, identificação do país e bandeira decorativa. Os dígitos reais ficam sobrepostos em strong com peso 900. A composição preserva a proporção e limita sua largura à coluna; patrimônio e identificação ausente continuam em texto, sem simular uma placa.

## Checklist reconstruído

A rota /checklist usa modules/checklists/preenchimento/presentation, com classes check-*, contexto compacto, roteiro lateral no desktop e seletor no celular. Respostas e requisitos incompletos são contagens distintas. Observação conforme é opcional sob demanda. Feedback de persistência permanece no rodapé, sem deslocar foco nem rolagem. Arquivos demonstrativos guardam somente o nome. A revisão vinculada às inspeções conserva ChecklistPagina.css, ChecklistWorkspace.css e o formulário compartilhado anterior.

## Consulta de ordens de serviço

Os painéis de Inspeções, Tratamento de não conformidades e Últimas ocorrências seguem a consulta de Equipamentos, com título, busca em cápsula de 24 px, filtros com indicador deslizante e registros verticais de 16 px com relevo azul discreto. Os resumos de registros seguem a paleta do Radar, com azul, petróleo, âmbar, verde e texto branco; todos os resumos seguem essa mesma paleta; no celular, o total ocupa a largura e os demais resumos se distribuem em duas colunas. As contagens gerais permanecem independentes da busca, e a quantidade de resultados anuncia o recorte atual. Limpar filtros restaura busca e situação.

`CardResize` mede a consulta durante filtragem, tratamento e troca de seção e anima sua altura por 400 ms. A rolagem nos três painéis começa no próximo quadro ao filtrar e confirma o fim após a expansão. Os cards usam padding vertical de 12 px e blocos de equipamento de 44 px. O wrapper permite o popup de período ultrapassar seus limites. Movimento reduzido desativa as transições. Estilos ficam restritos a `.pagina-inspecoes`; os consumidores compartilhados da Home preservam sua apresentação. No tema escuro, seleção e alertas recebem cores locais de contraste. Aceites e evidências estão em [tarefas de ordens](../specs/service-orders/tasks.md).

No escuro, os três painéis distinguem superfície principal (#162637), campos e superfícies suaves (#203448) e bordas (#405970). O destaque de borda/progresso tem tons claros próprios para azul, petróleo, âmbar e verde; o fundo dos resumos e ícones mantém a saturação e texto branco. Sombras usam preto e luz interna discreta. Estados de espera e execução acompanham a mesma paleta. Inputs, selects e textarea de tratamento e período herdam fundo, texto, borda e color-scheme escuros; textos principais dos registros mantêm hierarquia sobre rótulos secundários.

## Conciliação visual e operacional da Feature 006

Na consulta de inspeções, telas pequenas empilham as situações e resumos para preservar palavras e alvos de 44 px. Mostrar ações permanece visível para clique, toque e teclado; o gesto é uma alternativa. Ocultar nesta sessão preserva os totais centrais e permite restauração após recarga. A origem demonstrativa do Radar permanece visível acima dos indicadores mesmo quando as ajudas estão recolhidas.

No checklist demonstrativo, o painel por perguntas não apresenta o rodapé de salvamento retirado na 004. O checklist integrado preserva o salvamento explícito da 005; cópia preparada, evidências e fila continuam sob os casos de uso da execução. Limpar a seleção integrada não equivale a excluir uma resposta ou seus arquivos no servidor. Observação, IDs e bytes são preservados; retirada de foto exige a operação explícita da inspeção.
