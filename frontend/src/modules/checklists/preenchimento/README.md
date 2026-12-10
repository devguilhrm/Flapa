# Estrutura do Checklist

A rota `/checklist` é uma página React. O HTML de entrada da aplicação fica em `frontend/index.html`; a marcação dinâmica desta tela é JSX nos arquivos `.tsx`. Não há uma segunda página HTML para manter sincronizada.

```text
preenchimento/
  domain/
    dados.ts                    Tipos de modelos, grupos, itens e respostas
    pendencias.ts               Regras puras de obrigatoriedade
  application/
    persistir.ts                Operações de persistência do rascunho
  infrastructure/
    compatibilidade.ts          Adaptação dos serviços compartilhados existentes
  presentation/
    pages/
      ChecklistPagina.tsx       Composição das regiões e estados da página
    components/
      ContextoInspecao.tsx      Equipamento, modelo e progresso
      NavegacaoGrupos.tsx       Roteiro desktop e seletor mobile
      AreaRespostas.tsx         Perguntas, respostas, observações e evidências
    hooks/
      useChecklist.ts           Estado e interação do preenchimento
    opcoes-resposta.ts           Rótulos e valores dos controles de resposta
    styles/
      checklist.css             Estrutura, superfícies, navegação e responsividade
      checklist-formulario.css  Aparência dos itens, campos e evidências
      checklist-movimento.css   Receitas de seleção e troca de grupo, com movimento reduzido
  tests/                        Regras e interações verificáveis
```

## Separação por extensão

- `.html`: documento de entrada do Vite, em `frontend/index.html`.
- `.tsx`: marcação e componentes React, com propriedades e eventos tipados.
- `.ts`: tipos, regras, adaptadores, operações e hooks que não renderizam JSX.
- `.css`: apresentação visual; não há blocos de CSS embutidos nos componentes. A largura da barra de progresso é um valor dinâmico calculado pela tela.

O ponto de montagem dos adaptadores é `src/app/composicao/preenchimento.ts`. A apresentação usa os serviços montados ali; regras de pendências ficam no domínio. Os serviços antigos ainda atendem outros fluxos e não foram duplicados. A revisão em `/inspecoes/:inspecaoId/checklist` conserva sua apresentação própria.

## Referência visual

As skills Design Taste e Responsive Design orientam a apresentação. A área Responder é a superfície principal; o contexto fica em uma faixa compacta. O roteiro usa cards com números azuis em uma coluna no desktop, uma grade em larguras intermediárias e um seletor compacto no celular. Container queries usam a largura disponível no conteúdo, considerando barra lateral e janela dividida no tablet.

Transitions.dev está presente em CardResize (expansão de observações), SuccessCheck (confirmação após salvar) e no desenho do check de seleção. Os botões usam relevo por sombras, elevação de 2 px no hover e pressão no clique ou toque; “Só pendentes” permanece discreto. Os radios continuam nativos e navegáveis por teclado. A navegação dos cards mantém setas, Home e End. O movimento reduzido mostra o estado final sem animação nem deslocamentos. Não há nova biblioteca de UI instalada: a pessoa usuária esclareceu que “Elements UI” se refere às skills e ao estilo do projeto.

O painel de preenchimento centraliza título do grupo, pergunta, respostas e ações. A faixa de respostas ocupa até 660 px, com margens equilibradas. Limpar resposta usa tokens de erro e Adicionar observação compartilha os tokens de sucesso com Conforme. SVGs de orientação e obrigatoriedade ficam fora dos nomes acessíveis.

O roteiro atual usa AbasDeslizantes em uma barra arredondada acima do formulário, com fundo suave e cápsula branca ativa, conforme referência posterior. O CSS próprio fica em checklist-roteiro.css. Em telas estreitas as abas quebram em linhas; não há mais cards numerados nem seletor móvel.

SeletorEquipamento.tsx concentra a seleção visual por combobox, sem acessar armazenamento ou API. Seu CSS em checklist-seletor.css usa Menu Dropdown com azul claro, cápsulas arredondadas e seleção explícita. O bloco do modelo usa petróleo da Home. Navegação: setas, Home/End, Enter/Espaço para confirmar, Escape/Tab ou clique externo para fechar. O foco permanece no acionador e movimento reduzido remove transições.
