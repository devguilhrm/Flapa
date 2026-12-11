---
name: responsive-design
description: >-
  Cria e revisa interfaces web responsivas com foco mobile-first, incluindo
  layouts fluidos, breakpoints, tipografia adaptável, formulários e áreas de toque.
  Use ao criar páginas ou corrigir problemas de layout entre celular, tablet e desktop.
---

# Design responsivo

Use esta skill como orientação complementar ao construir ou revisar interfaces web. Neste projeto, preserve React, TypeScript, CSS separado por página/componente e os estilos globais existentes. Não adicione frameworks de CSS sem necessidade.

## Abordagem

- Comece pela menor largura suportada, 320 px, e amplie progressivamente para tablets e desktops.
- Prefira layouts fluidos com Grid e Flexbox, `minmax()`, `auto-fit`, `%`, `rem` e `clamp()`. Evite larguras rígidas que provoquem rolagem horizontal.
- Use media queries mobile-first com `min-width` quando possível. Breakpoints de referência: 640 px, 768 px, 1024 px, 1280 px e 1536 px; ajuste-os ao conteúdo, não a modelos específicos de aparelho.
- Reorganize conteúdo estreito em vez de esconder informações necessárias. Tabelas podem virar cartões ou permitir rolagem horizontal claramente indicada quando a estrutura tabular for essencial.
- Mantenha texto do corpo legível, idealmente a partir de 1 rem, e use `clamp()` para escalar títulos e espaçamentos sem saltos abruptos.
- Garanta alvos de toque de pelo menos 44 × 44 px e espaço suficiente entre ações. Inputs, selects e textareas devem caber na tela e continuar utilizáveis com teclado virtual.
- Para imagens, use dimensões fluidas, proporções adequadas, texto alternativo útil e carregamento tardio abaixo da dobra quando aplicável.
- Preserve foco visível, contraste, rótulos, ordem de leitura e suporte a `prefers-reduced-motion`.

## Breakpoints de referência

| Largura mínima | Uso comum |
| --- | --- |
| 640 px | Celulares grandes e layouts compactos |
| 768 px | Tablets em retrato |
| 1024 px | Tablets em paisagem e desktops pequenos |
| 1280 px | Desktops comuns |
| 1536 px | Telas grandes |

Escolha o breakpoint pelo ponto em que o conteúdo deixa de caber com conforto. Não crie uma regra para cada dispositivo.

## Verificação de interface

Antes de considerar uma interface responsiva concluída, confira:

- 320, 768, 1024, 1280 e 1536 px;
- ausência de rolagem horizontal inesperada;
- texto legível, controles sem corte e áreas de toque adequadas;
- navegação acessível e conteúdo essencial disponível em todas as larguras;
- formulários utilizáveis com toque, teclado e leitor de tela;
- imagens sem distorção ou excesso de resolução no celular.

Se a interface depender de conteúdo real, examine também estados vazios, mensagens, textos longos e carregamento. Não declare verificação visual realizada sem realmente conferir a página nesses tamanhos.

## Referência de origem

Adaptado de [web-design-skills/02-responsive-design](https://github.com/lotfb86/web-design-skills/blob/main/02-responsive-design/SKILL.md). Esta versão foi ajustada ao frontend React/CSS deste projeto e não replica os exemplos específicos de Tailwind ou Astro da referência.
