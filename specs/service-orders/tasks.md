# Trabalho e evidência

- [x] Java 25, estrutura modular e regras AGENTS em inglês para código/arquivos.
- [x] Ordem, checklist, revisão, foto, pendências, selagem, confirmação e PDF.
- [x] Retificação e NC preservada, ciclos e verificador independente.
- [x] Protocolo de comandos offline e recibos duráveis.
- [x] Transporte Kafka e notificações idempotentes.
- [x] Agenda, cálculos centrais e indisponibilidade explícita de confiabilidade sem coleta.
- [x] Migrations, modelo aplicado/alvo, diagramas e guias.
- [x] Surefire/Failsafe e verificação local Java 25.
- [ ] Projeto APK e seus testes de reinício/conectividade: aplicação externa a este repositório.
- [ ] Provedor OIDC/push e infraestrutura de homologação: configuração de ambiente.
- [ ] Extensões detalhadas em docs/features.md: coleta de confiabilidade, delta, fotos de correção e demais comandos ainda não expostos.

## Consulta visual — documento de equipamentos (11/12/2026)

- [x] Ler texto e sete imagens do documento, instruções locais, referências e skills aplicáveis.
- [x] Demonstrar falha de comportamento para quantidade anunciada e limpeza de filtros: dois novos cenários falharam antes da implementação; os sete existentes passaram. O primeiro comando foi impedido por `spawn EPERM` e não foi contado como falha de negócio; a reexecução com subprocessos permitidos comprovou os cenários.
- [x] Reorganizar resumos, busca, abas e listas dos três painéis conforme Equipamentos/Home, preservando arquivos, componentes e fluxos de tratamento.
- [x] Animar altura com CardResize existente e respeitar movimento reduzido: no Chrome, altura passou de 1279 px por 1154/1047/962 px até 748 px; duração CSS de 300 ms. Movimento reduzido zerou as transições de altura e indicador.
- [x] Verificar tratamento, filtros, tipagem, testes, formatação, arquitetura e build: 55 arquivos de testes e 310 testes aprovados; nove testes da página aprovados. Tipagem, build, Prettier e arquitetura (251 arquivos fiscalizados) aprovados.
- [x] Registrar verificações visuais: Chrome headless na rota `/inspecoes`, com sessão demonstrativa isolada. Foram conferidos os três painéis nas larguras 320, 390, 768, 1024, 1280 e 1440 px, temas claro/escuro (36 combinações), sem rolagem horizontal. Controles principais medidos com pelo menos 44 px, foco único na cápsula de busca e setas alternando foco/seleção das abas. Capturas revisadas em celular e desktop; contraste de alertas/seleção escuros e largura da busca de ocorrências corrigidos.
- [x] Conferir calendário após filtro sem resultados: popup coube em 390 px, Escape fechou e devolveu foco ao acionador; limpar filtros restaurou três ocorrências. A área com altura animada permite o calendário ultrapassar seus limites sem corte.

Limites: validação com dados demonstrativos e armazenamento local; não houve homologação com API real, dispositivo físico ou leitor de tela. Backend, migrations e protocolo offline não foram alterados nesta fatia visual. O servidor de desenvolvimento já existente foi preservado.

## Refinamento de largura e animação

- [x] Conferir o cenário visual antes da alteração: em 1440 px o registro media 1035 × 196,5 px e a transição durava 300 ms; os critérios novos falharam no navegador.
- [x] Limitar registros de inspeção a 840 px e aumentar a transição de altura da consulta para 600 ms com os tokens existentes.
- [x] Conferir no Chrome em 320, 390, 768, 1024 e 1440 px: sem rolagem horizontal; em desktop o card passou a 840 × 196,5 px. As alturas nas demais larguras permaneceram iguais. Movimento reduzido mantém duração zero.
- [x] Executar tipagem, testes, build e formatação após o refinamento: 310 testes em 55 arquivos aprovados, build, tipagem, Prettier e arquitetura aprovados.
- [x] Ajustar também o painel inteiro de registros para no máximo 960 px, centralizando painel e cards de até 840 px; preservar largura fluida nas telas menores e transição de 600 ms.
- [x] Conferir a centralização no Chrome em 320, 390, 768, 1024 e 1440 px: diferença entre centros de painel/card igual a zero e ausência de rolagem horizontal. Em 1440 px, painel de 960 px e cards de 840 px.
- [x] Atualizar a largura máxima do painel para 1250 px após a referência com linhas vermelhas; manter cards centralizados de até 840 px e animação de 600 ms. As medidas de 960 px acima registram a versão anterior.
- [x] Validar o ajuste da referência: Chrome em 390, 1538 e 1920 px, painel de até 1250 px, cards de até 840 px, centros coincidentes e sem rolagem horizontal. Tipagem, build, lint e 310 testes aprovados.
- [x] Aplicar a paleta existente do Radar aos resumos de registros, com texto branco, e aos destaques dos cards por situação; preservar largura, centralização e duração da animação.
- [x] Conferir no Chrome temas claro/escuro: resumos com as cores exatas do Radar e números/rótulos brancos. Capturas revisadas nos dois temas. Suíte com 310 testes aprovada.
- [x] Ampliar os cards para a largura interna disponível com recuo simétrico de 40 px em desktop, reduzido até 16 px em telas pequenas. Remover o limite anterior de 840 px e o padding lateral adicional da lista.
- [x] Medir no Chrome: em 1538 px, painel de 1250 px e cards de 1168 px, com 40 px de cada borda interna; em 320/390 px, recuos de 16 px. Sem rolagem horizontal nas quatro larguras verificadas (incluindo 768 px). Tipagem, build, lint e 310 testes aprovados.
- [x] Confirmar a intenção de acompanhar novos cards com rolagem suave. Dois testes de comportamento falharam pela ausência de rolagem e passaram após implementação: aumento revela o último registro, montagem e redução não rolam, movimento reduzido usa rolagem imediata. Onze testes da página aprovados.
- [x] Conferir no Chrome a passagem de um para quatro registros: antes a posição ficava em 5304 px; após a alteração percorreu posições intermediárias de 5306 até 5674 px, mostrando o último card durante a expansão de 780 para 1311 px.
- [x] Validar acompanhamento de rolagem: 312 testes em 55 arquivos aprovados, tipagem, build, formatação e arquitetura aprovados.
- [x] Adicionar SVGs aos cinco resumos e a código, checklist, responsável, início e progresso dos registros, reutilizando Icone e acrescentando relógio/cancelamento com consumidores reais. Ícones são decorativos e preservam rótulos acessíveis. Conferência no Chrome em 320, 390 e 1538 px, sem rolagem horizontal; rótulos dos resumos menores empilham abaixo do ícone. 312 testes aprovados.

## Rolagem até o fim em toda filtragem

Decisão posterior: acompanhar sempre o fim da página substitui a regra anterior de rolar apenas ao aumentar resultados.

- [x] Confirmar falha dos dois testes atualizados: a versão anterior não chamava rolagem até o fim ao reduzir resultados. Validar aumento, redução, lista vazia, busca com a mesma quantidade e preferência por movimento reduzido.
- [x] Aguardar a transição CSS antes de calcular a altura do documento, cancelar timers/listeners anteriores e ajustar eventual diferença residual ao receber scrollend. Não rolar na montagem inicial.
- [x] Conferir no Chrome cinco trocas de situação (1, 4, 2, 1 e 0 registros): distância até o fim igual a zero em todas. Os primeiros ensaios mostraram diferenças de 2–20 px; a correção final eliminou essa diferença.
- [x] Suíte completa com 312 testes aprovada; após a correção residual, onze testes da página, tipagem, build, lint e arquitetura aprovados novamente.

## Compactação e aplicação aos três painéis

- [x] Demonstrar três falhas antes de produção: rolagem normal não iniciava antes de 250 ms com transição de 600 ms; busca/situação de NC e últimas ocorrências não rolavam. Após a alteração, os treze testes da página passam, incluindo filtro de criticidade.
- [x] Compartilhar rolagem por `useRolagemFiltros`, iniciando no próximo quadro e confirmando o destino após expansão; busca/situação de NC e busca/situação/equipamento/criticidade/período de últimas ocorrências usam o mesmo comportamento.
- [x] Aplicar painel central de 1250 px, recuos laterais fluidos de 16–40 px, paleta do Radar, SVGs e resumos gerais aos três painéis. `ResumoNaoConformidades` tem dois consumidores reais; ícones da tabela são opcionais para preservar a Home.
- [x] Reduzir altura sem esconder campos ou ações: padding vertical de 12 px, gaps de 8–10 px e bloco de equipamento de 44 px. Em desktop, card de inspeção mediu 159 px, NC crítica 239 px e ocorrência 92 px. Alertas e ações de tratamento permanecem visíveis.
- [x] Conferir Chrome em 320, 768 e 1538 px nos temas claro/escuro (18 combinações): sem rolagem horizontal nem transbordamento nos rótulos de resumo; recuos simétricos de 16 px no celular e 40 px no desktop. Início da rolagem medido entre 47 e 67 ms nos três painéis e distância final ao rodapé igual a zero.
- [x] Validar 314 testes em 55 arquivos, tipagem, build, Prettier e arquitetura (253 arquivos). Entre os testes afetados, os doze da Home e os fluxos de tratamento/encaminhamento passaram.

## Atualização do tema escuro

- [x] Atualizar superfícies, bordas, sombras, hierarquia de texto, campos e botões dos três painéis com tokens locais; manter fundos saturados dos resumos e ícones e criar destaques claros para progresso/bordas.
- [x] Revisar capturas dos três painéis no Chrome. A relação de contraste medida da barra de progresso com o trilho passou de 1,65 para 5,15; rótulos dos resumos ficaram entre 5,25 e 11,42. Estados de espera usam âmbar e execução petróleo.
- [x] Conferir formulário de NC e calendário em 320 px no escuro: campos com texto claro, superfície #203448, bordas #405970 e controles nativos escuros; popup de período coube sem rolagem horizontal.
- [x] Validar 314 testes em 55 arquivos, tipagem, build, lint e arquitetura (253 arquivos).

- [x] Refinar movimento da consulta com transitions-polish/motion-design: altura 400 ms, detalhes 250 ms, entrada das abas 250 ms e hover sem interpolação de sombra. Tipos, build, arquitetura e formatação CSS aprovados. Suíte completa: 320/321, com falha de matchMedia em App.test.tsx; reexecução de rotas/inspeções: 26/26. Chrome headless: 36 combinações das três abas, larguras 320/768/1440, temas claro/escuro e movimento normal/reduzido sem overflow horizontal; movimento reduzido com animação none e transição 0s. Sem medição de FPS ou homologação da API.

- [x] Refinar organização de Ordens de serviço: extrair TratamentoNaoConformidade com dados/callbacks tipados, remover reexports do hook e importar contratos de seus proprietários; alinhar filtros das três abas em FiltrosConsulta. Cobertura anterior: 38/38 do módulo. Após refatoração: 321/321 testes, typecheck, build e lint aprovados; arquitetura fiscalizou 256 arquivos sem violações/ciclos. Estilos, rotas e persistência preservados. Validação desta refatoração por testes; sem nova homologação visual/API.

- [x] Adicionar Recolher/Expandir agenda com aria-expanded/aria-controls e conteúdo hidden preservado. Reservar horário reabre/foca o formulário e Tela cheia reabre a programação. Otimizar QuadroEquipe com memo e referências estáveis de dias/ordens. TDD: dois testes falharam pela ausência do botão; após implementação 14/14 testes de grade/tela cheia e 323/323 na suíte completa. Tipos, build e lint aprovados. Chrome: seis combinações de 320/768/1440 px e temas claro/escuro, conteúdo/formulário ocultos e sem overflow horizontal; cabeçalho recolhido de 153 px no desktop. Sem benchmark de FPS.

- [x] Padronizar os seletores com Accordion da skill transitions-dev: tokens compartilhados de 250 ms, painel grid do checklist, revelação vertical dos pickers nativos e GlideSelect e SetaAccordion reutilizada no botão da agenda/Recolhivel. Cobertura anterior 18/18; afetados 23/23; suíte completa sem falhas nos 55 arquivos, build/tipos/lint aprovados. Chrome confirmou pickers com base-select, abertura 250 ms, seta invertida e ausência de overflow em 390/1440 px para Ordens/Equipamentos; Radar conferido em 390 px. Checklist conferido nas duas larguras. Movimento reduzido zerou as transições conferidas. Navegadores sem base-select mantêm o seletor nativo padrão.

- [x] Reutilizar SwipeRow da Home nos cards de inspeção/NC, com ações existentes escolhidas pelo usuário e alternativa de teclado. Dois testes falharam antes da implementação; depois passaram, com 325/325 na suíte completa. Tipos, build e lint aprovados (258 arquivos na checagem arquitetural). Chrome: arraste real revelou ação e abriu detalhes sem remover card; botão de Últimas ocorrências manteve coordenadas e largura antes/depois em 320/768/1440 px, sem overflow. Formulário de NC revisado conforme Equipamentos/Agendamento, com dois grupos e rodapé de ações. Layout desktop conferido no Chrome; sem homologação de API.

- [x] Registro histórico da 004 (semântica substituída pela 006): adicionar Remover às ações laterais de inspeção/NC, com preferência local persistida e Desfazer remoção. TDD: três cenários falharam antes da implementação e passaram depois; caso adicional cobre erro de gravação mantendo o card. Suíte completa: 329/329, tipos/build/lint aprovados; arquitetura fiscalizou 260 arquivos. Remoção não altera dados centrais, evidências ou histórico. Sem nova conferência de gesto no navegador nesta alteração; interação validada pelos testes de apresentação.

- [x] Retirar o aviso Possível impedimento de uso do resumo do card de NC e remover os estilos sem consumidores. Regressão adicionada ao teste de verificação: falhou antes da retirada do aviso. Especificação atualizada; encaminhamento e verificação continuam no tratamento.

- [x] Remover o aviso geral de impedimento de uso em NC e seus estilos sem consumidores. Compactar horizontalmente os resumos compartilhados de NC/Últimas ocorrências: máximo 780 px; altura dos cards 112 px, reduzida a 104 px no mobile, com recuo adicional de 8 px. Regressão falhou antes da retirada do aviso. 329/329 testes e build aprovados. Chrome conferiu as duas abas em 320/390/1440 px: sem aviso/overflow; desktop com cards de 241 x 112 px, mobile com 201/271 x 104 px.
