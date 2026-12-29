# Plano aplicado

Java 25, Spring Boot, JDBC/PostgreSQL/Flyway; domínio e casos de uso desacoplados de frameworks. Implementações por capacidade; DTOs HTTP separados do domínio. Transações e savepoints externos via porta. Arquitetura verificada por ArchUnit. Kafka para notificações com outbox/inbox, sem particionar o backend em serviços.

Validação de persistência e locks no PostgreSQL real temporário; Kafka embarcado para transporte/replay. API de sincronização reutiliza casos de uso. PDF usa manifesto canônico. Os guias de arquitetura e banco registram as decisões e os limites de cada modelo.

## Apresentação da consulta — 11/12/2026

Refinamento em 14/12/2026 com as skills locais `transitions-polish` e `motion-design`: altura da consulta em 400 ms, detalhes em 250 ms e entrada dos painéis em 250 ms/8 px. Animações de entrada usam transform/opacity e apenas montagem; hover deixa de interpolar sombra. Sem bibliotecas adicionais ou alteração dos componentes compartilhados.

Preservar os componentes, hooks, nomes e diretórios de `frontend/src/modules/inspecoes/registros`. Reorganizar os painéis existentes e ajustar seu CSS com escopo em `.pagina-inspecoes`, sem importar estilos privados de Equipamentos. Reutilizar `AbasDeslizantes`, `CardResize` e ícones existentes. Aplicar as skills locais `transitions-dev` (Card resize/Tabs sliding) e `responsive-design`, respeitando `frontend/DESIGN.md`.

Antes da implementação, testar quantidade anunciada, limpeza de busca/situação e preservação dos totais. Executar a suíte de apresentação afetada, tipagem, suíte completa, formatação, arquitetura e build. Verificação visual usa a rota real e compara temas, larguras e movimento reduzido; registrar limites concretos se navegador estiver indisponível.

### Organização da apresentação — 14/12/2026

Ocultar nos cards é uma preferência da consulta na sessão da aba. `application/remover.ts` coordena IDs tipados de inspeção/NC; `infrastructure/registros-removidos-local.ts` usa `sessionStorage` com o prefixo `flapa:consulta-oculta:v2:` e contexto de modo/ator/frente. Não migra a antiga chave global de localStorage. A composição entrega a operação ao hook; logout limpa somente essas preferências. A fonte original, totais centrais e Últimas ocorrências são preservados. O recorte muda somente após gravação bem-sucedida; Desfazer ocultação restaura o último ID e Mostrar registros ocultos restaura todos, mesmo após remontagem. Não existe exclusão central/API. Ações laterais têm 88 px cada e Mostrar ações é um alvo visível de pelo menos 44 px, também acessível por teclado.

O gesto de arrastar da Home foi promovido de `inspecoes/agenda` para `components/interaction/SwipeRow`, com CSS e licença preservados. `RegistroDeslizavel`, proprietário da consulta, configura apenas ações já existentes e desativa a confirmação por arraste completo. A ação primária com `fullSwipe=false` executa sem colapsar/remover a linha. Home mantém a configuração de remoção anterior. A grade de Últimas ocorrências não depende mais do estado expandido para posicionar ações; o botão reserva 160 px para ambos os rótulos. O formulário de NC usa stylesheet local e grupos de campos, conforme Equipamentos e Agendamento, mantendo as regras e os contratos.

Agenda recolhível: manter o conteúdo montado com `hidden` para preservar filtros e rascunhos, sem layout/pintura do conteúdo oculto. `QuadroEquipe` usa `memo`; dias e ordens da semana têm referências estáveis por `useMemo` em `PainelDisponibilidade`, evitando renderização da grade nas edições locais do formulário de reserva. Dados/semana/callbacks alterados continuam atualizando a grade. O contêiner de conteúdo transmite o espaço flexível no modo tela cheia.

`presentation/pages/InspecoesPagina.tsx` compõe agenda, abas e painéis. `presentation/hooks/useInspecoes.ts` coordena estado e casos de uso; não reexporta rótulos ou tipos do domínio. Componentes importam os contratos diretamente de seus proprietários. `UltimasOcorrencias` deriva sua projeção da consulta de domínio, sem depender do estado completo do hook da página.

`PainelNaoConformidades` cuida da consulta e abertura do tratamento. `TratamentoNaoConformidade` recebe o registro, erro e callbacks tipados para apresentar encaminhamento, edição e histórico; persistência e validação de negócio continuam nos casos de uso existentes. As três abas mantêm critérios no tipo `FiltrosConsulta`, com estado e limpeza independentes. A composição traduz esses critérios para a consulta existente, preservando seus contratos.

Os estilos continuam no módulo proprietário, com a mesma ordem de imports e os componentes compartilhados existentes. Não há diretórios globais novos, novas bibliotecas ou mudança de rota, armazenamento ou API nesta refatoração.

`useRolagemFiltros` é compartilhado pelos três painéis. Compara os filtros anteriores e inicia `window.scrollTo` no próximo quadro; confirma o destino após a duração CSS da expansão, com pequena margem. Limpa quadro, timer e listener quando novos filtros chegam ou a seção desmonta. Movimento reduzido rola imediatamente. `ResumoNaoConformidades` compartilha a mesma população geral entre tratamento e últimas ocorrências. O componente de tabela mantém ícones opcionais; sua apresentação na Home não recebe os estilos locais da página de ordens.
