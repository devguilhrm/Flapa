# Refatoração estrutural do frontend FLAPA

Atualização da Feature 006: os refinamentos abaixo foram conciliados com as integrações da 005. Decisões vigentes de modos, ocultação, evidências, origem dos dados e validação estão na [união das features](../006-merge-features/integration-report.md). Números de validações antigas permanecem como evidência histórica.


## Objetivo

Concluir a organização da escrita e das responsabilidades do frontend segundo os princípios já aplicados ao backend: módulos por capacidade, domínio independente, casos de uso, adaptadores, composição explícita, contratos claros, testes comportamentais e ausência de abstrações sem consumidor.

O projeto está em `frontend/`, no repositório FLAPA, branch `feature-003`. O planejamento não autoriza considerar concluída uma tarefa ainda não implementada. Novos commits devem ocorrer somente depois da refatoração prevista e das validações obrigatórias. Os commits locais anteriores `0acb0de` e `0c6ebab` já existem; este plano não prevê apagá-los ou reescrevê-los.

## Comportamento preservado

### Gestos na consulta de inspeções

Na página de inspeções, deslizar para a esquerda na barra superior avança uma aba; para a direita retorna. Cada barra de situações altera somente o próprio filtro. Um gesto exige ao menos 48 px e predominância horizontal, preservando rolagem vertical e zoom. Os extremos não circulam. Cliques, teclado e ações laterais dos cards permanecem independentes.

A direção inicial é reconhecida após 10 px: movimentos verticais não se convertem em troca de aba ao mudar de direção. Gestos cancelados ou com perda de captura não alteram a seleção. Ao deslizar com foco na barra, o foco acompanha a opção selecionada sem rolar a página. O clique gerado ao soltar um deslize é descartado; o clique seguinte e o teclado continuam funcionando. As opções mantêm área de toque mínima de 44 px.

Durante o arraste horizontal, o indicador e o texto selecionado acompanham o ponteiro em até 28 px, com resistência nos extremos e retorno suave ao soltar ou cancelar. Uma dica com seta bidirecional mostra “Clique ou deslize para trocar de aba/filtro”; a seta anima três vezes e a dica desaparece na primeira interação. Movimento reduzido mantém a dica estática e desativa deslocamentos e transições.

### Ajuste do preenchimento de checklist

“Adicionar observação” fica ao lado de “Limpar resposta”, com quebra de linha quando faltar espaço. “Limpar resposta” remove a seleção, o texto da observação e a seleção de evidências do item, recolhe os campos opcionais e permite selecionar novamente o mesmo arquivo. Outros itens permanecem intactos. Tocar novamente na opção de resposta continua apenas desmarcando a condição, preservando o conteúdo. A limpeza da seleção local não representa exclusão de arquivos já enviados ao servidor.

### Ajuste temporário: cards de inspeções na Visão geral

Somente o gesto de deslizar dos cards de “Inspeções de hoje” fica desativado. Clique e teclado continuam revelando as ações de editar/excluir; detalhes e desfazer continuam funcionando. O componente e suas ações permanecem implementados; para reativar o gesto, remova `swipeEnabled={false}` do `SwipeRow` em `frontend/src/modules/inspecoes/agenda/presentation/components/CardAgenda.tsx`. Os demais consumidores mantêm o gesto habilitado por padrão.

- Cadastro, filtros, detalhes, histórico, calendário e identificação de equipamentos.
- Checklist por categoria, seleção de equipamento, respostas, observações, evidências, progresso e recuperação de rascunho.
- Listagem, pesquisa e filtros de ordens, além da agenda e das abas de ocorrências e NC.
- Seletores de período, limpeza de filtros e melhorias visuais incorporadas por Jônathas.
- Funcionalidades de equipamento e checklist incorporadas por Gleidson.
- Tratamento de NC, exigência de verificação já existente na interface e histórico das alterações.
- Fórmulas, filtros, séries, Pareto, MTBF, MTTR e confiabilidade existentes no radar.
- Rotas e parâmetros de URL; chaves, formatos e identificadores de dados locais; contratos HTTP em uso.
- Navegação por perfil, responsividade, tema, acessibilidade e suporte a movimento reduzido.

Preservar comportamento em uma refatoração não significa homologar todas as regras atuais como o produto final. Alterações de regra de negócio serão propostas separadamente, com aceites próprios.

## Padrões de destino

| Responsabilidade | Destino | Limite |
| --- | --- | --- |
| Regras, políticas, estados e fórmulas | `modules/<área>/<fluxo>/domain` | Sem React, navegador, cliente HTTP, armazenamento ou composição. |
| Coordenação de operações | `application` | Recebe portas e dados; não importa adaptadores concretos. |
| HTTP, DTOs, serialização, armazenamento e exemplos | `infrastructure` | Traduz mecanismos externos para o contrato da aplicação. |
| Páginas, componentes e estado de interação | `presentation` | Não contém regras de negócio ou gravações diretas. |
| Conexão dos casos de uso com implementações | `app/composicao` | Não decide conflitos de agenda nem regras de tratamento. |
| Contrato entre capacidades | Contrato público do proprietário | Sem import de infraestrutura privada de outro módulo. Criar `api` somente quando houver fronteira e consumidor reais. |
| Componentes compartilhados | `components/<responsabilidade>` | Sem depender de páginas e infraestrutura específicas de um fluxo. |
| Formatação e imports | Prettier, TypeScript e verificação arquitetural | Não substituem revisão de responsabilidade ou testes. |

Não reproduzir Spring, JPA, controladores Java ou uma interface por classe no React. A adaptação é das responsabilidades. Manter o vocabulário português já adotado no frontend e os nomes técnicos das camadas; registrar exceções de nomes para não misturar convenções durante a migração.

## Critérios de aceite globais

1. Serviços globais mistos migrados por operação, com consumidores atualizados e pontes removidas quando perderem o último consumidor.
2. Domínio e aplicação independentes de apresentação e de adaptadores; contratos usados entre módulos e composição sem regras de negócio.
3. Hooks coordenam interação e chamadas de aplicação. Validação, cálculo e criação de eventos pertencem ao núcleo apropriado.
4. Cada arquivo tem responsabilidade identificável. Quebras de linha, imports e JSX são legíveis e verificados automaticamente.
5. Persistência, modo demonstrativo e HTTP têm responsabilidades explícitas; não há uma segunda fonte de tipos ou de regras.
6. Evidências de preservação funcional e visual registradas, incluindo cenários negativos pertinentes a cada fluxo.
7. Tipagem, formatação, regras arquiteturais, testes afetados, suíte completa e build aprovados. Teste pulado não conta como aprovação.
8. Documentação descreve a estrutura real. Dependência remanescente exige justificativa e tarefa identificada; não pode ser omitida para declarar a migração pronta.
9. Nenhum novo commit antes do fechamento da refatoração e dos gates definidos em `tasks.md`.

## Fora desta refatoração

Implementar autenticação real, novos endpoints do backend, PDF, sincronização offline durável, novas fórmulas, mudança de regra de liberação, alteração de perfis e publicação em produção. Lacunas desses recursos serão registradas como trabalho funcional, sem serem misturadas à organização do código.

## Referências locais

- [Tarefas verificáveis](tasks.md).
- [Plano e dependências](plan.md).
- [Princípios implementados no backend](../../docs/architecture.md).
- [Instruções do frontend](../../frontend/AGENTS.md).
- [Revisão anterior e limitações](../../frontend/docs/revisao-codigo-feature-003.md).

## Ajuste visual da checklist — 15/12/2026

- Área central limitada a 960 px e respostas/detalhes a 560 px, respeitando a largura disponível.
- Barra de pendências e botão “Salvar rascunho” removidos do preenchimento. O card de progresso mantém a contagem de requisitos. A tela continua apresentando erros de envio de evidências. Essa remoção não adiciona salvamento automático.
- Estados de erro no tema escuro usam texto claro sobre fundo vermelho escuro; a marca de seleção contrasta com o círculo nos dois temas.
- O preenchimento permite percorrer todos os itens do grupo, sem o botão “Só pendentes”.
- Card de progresso em coluna: anel espesso e percentual central no topo, título e contagem abaixo, requisitos em caixa separada. Mantém cores do tema e cálculo de progresso existentes.
- Dimensões seguem o card de equipamento: cartões superiores com altura alinhada pelo conteúdo, padding de 18 px (14 px em telas estreitas), indicador compacto de 88 px e formulário com raio de 12 px. Espaçamento de 16 px entre regiões; nenhum cartão recebe altura fixa que corte conteúdo.
- Tocar novamente na resposta selecionada limpa apenas a condição, preservando observação e evidências.
- Uma pergunta aparece por vez no desktop e no mobile. Arrastar à esquerda avança e à direita retorna; os limites atravessam grupos sem circular. Respostas permanecem preservadas. Rolagem vertical, gestos curtos, multitoque e gestos iniciados em campos e botões não trocam perguntas. Botões e abas continuam disponíveis para navegação sem gesto.
- O painel de respostas inclui o cabeçalho “Responder · Grupo…” e o título do grupo. Esse conjunto acompanha o ponteiro e a transição dos botões, com captura horizontal e retorno elástico se o gesto for curto ou atingir o limite. Seu contêiner recorta o deslocamento e contém overscroll horizontal, mantendo o restante da página parado. Cliques produzidos ao terminar um arrasto são ignorados.
- A troca usa [Panel reveal](https://transitions.dev/detail.html?t=panel-reveal), obtido pelo CLI oficial e adaptado ao eixo X: saída de 180 ms e entrada de 260 ms (440 ms no total), deslocamento de entrada de 56 px, sem desfoque e easing cubic-bezier(0.22, 1, 0.36, 1), configuráveis por tokens CSS. Botões de grupos, abas e botões de perguntas usam a mesma saída/entrada do arrasto; cliques repetidos durante a transição não saltam grupos. Retorno elástico em 320 ms. A saída continua da posição atual por até 56 px, limitada à largura do painel. O arrasto usa resistência progressiva, mais forte nos extremos; uma dica estática orienta antes do gesto e informa continuar, soltar ou limite durante o movimento. As setas se afastam discretamente quando o gesto atinge 60 px. A entrada do contexto tem atraso de 50 ms e respostas/botões sobem 2 px no hover com mouse; movimento reduzido desativa esses efeitos. Movimento reduzido elimina deslocamento, desfoque e espera. A implementação usa Motion já instalado, sem nova dependência de produção.
- Verificação em Edge: mouse em 1440 px e toque em 390 px mantiveram scroll e posição do cabeçalho geral da página, sem overflow horizontal; cabeçalho do grupo e respostas se deslocaram juntos. Confirmadas as fases de saída/entrada também pelo botão Próximo grupo, a seleção ao retornar e a navegação imediata com movimento reduzido. Suíte: 344 testes aprovados com configuração temporária de caminhos absolutos; typecheck e build aprovados.

## Ações por deslize na agenda — 15/12/2026

- Deslizar para a esquerda o resumo do card de inspeção revela Editar e Excluir, com mouse ou toque, sem abrir os detalhes nem mover a página horizontalmente.
- O arrasto fica limitado entre a posição fechada e os 160 px das duas ações. Não há deslocamento para o lado sem ações nem espaço vazio além dos botões, inclusive durante o retorno animado. Deslizar para a direita fecha um card aberto até o início, sem ultrapassá-lo.
- Limites confirmados em Edge com mouse e toque: 0 px no sentido bloqueado, -160 px ao abrir e 0 px ao fechar, sem abrir detalhes. Regressões cobrem também o sentido espelhado. Typecheck, build e 355 testes aprovados, com configuração temporária de caminhos absolutos para a suíte.
- Editar usa o formulário existente; Excluir usa a remoção existente com Desfazer. Deslize completo não exclui automaticamente.
- Botões diretos permanecem disponíveis. Teclado permite revelar as mesmas ações; gesto cancelado retorna à posição inicial. O clique gerado ao terminar um arrasto não abre o detalhamento.
- Outros consumidores de SwipeRow preservam o comportamento padrão; somente a agenda permite iniciar o gesto no botão de resumo por seletor explícito.
- Verificado em Edge com mouse em 1440 px e toque em 390 px, no tema escuro: as duas ações aparecem, Editar abre o formulário e o scroll permanece inalterado. Typecheck, build, arquitetura e 346 testes aprovados; suíte executada com configuração temporária de caminhos absolutos.

## Rolagem inicial de todas as páginas — 15/12/2026

- Toda navegação abre no topo, sem herdar a rolagem anterior: acesso direto, menu, voltar/avançar, redirecionamento, nova visita à mesma URL e alteração de parâmetros.
- A prevenção fica na raiz da aplicação, fora das páginas e do Suspense, cobrindo também login e páginas carregadas sob demanda. A restauração automática do navegador permanece desativada enquanto a aplicação estiver montada; pageshow reinicia a posição ao restaurar a página do cache de navegação.
- O retorno ao topo é imediato. Atualizações locais de campos, filtros e conteúdo, sem nova navegação, não reiniciam a rolagem; interações locais continuam sob responsabilidade da própria página.
- Verificado em Edge no desktop (1440 px) e no mobile (390 px): Equipamentos, Configurações, Ordens de serviço, Radar, Visão geral e Checklist abriram com scrollX/scrollY iguais a zero. Recarregar e voltar/avançar também iniciaram no topo, sem erros de execução.
- Typecheck, build, arquitetura e 351 testes aprovados; suíte executada com configuração temporária de caminhos absolutos.

## Cabeçalhos e abas das consultas de inspeções — 15/12/2026

- A barra Inspeções / Não conformidades / Últimas ocorrências fica centralizada e limitada a 760 px, respeitando a largura disponível em telas menores.
- Título e descrição de Registros de inspeção, Tratamento de não conformidades e Últimas ocorrências ficam centralizados nos respectivos painéis. Os cabeçalhos de outras páginas mantêm seus próprios estilos.
- Verificado em Edge com 1440 e 390 px: barra com 760 e 362 px, respectivamente, e os seis textos centralizados sem overflow horizontal. Typecheck, build e 355 testes aprovados, usando configuração temporária de caminhos absolutos na suíte.
- Na composição com resumo de não conformidades, somente a pesquisa é estreitada e centralizada: sua largura é a média entre os 780 px do topo e a largura disponível da base, limitada a 100% em telas menores. Resumo e filtros de situação mantêm suas dimensões, formando a composição em pirâmide.
- O painel Tratamento de não conformidades fica centralizado e limitado a 1040 px, aproximando as laterais do cabeçalho, resumo e filtros às dos registros. Em telas menores ocupa somente a largura disponível.
