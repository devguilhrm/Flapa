# Fluxo operacional de ordens de serviço

Implementar o fluxo descrito em [features](../../docs/features.md) e [contrato HTTP](../../docs/api-guide.md), usando identidade JWT, frente histórica e controle de versão. Ordem, revisão, evidência, NC, ciclo, confirmação e PDF têm identidades distintas.

## Aceites

- Abertura idempotente por UUID/contexto e acesso negado entre frentes.
- Cancelamento com motivo/instante, auditoria e evento atômicos; concorrência confirma apenas uma escrita.
- Checklist publicado imutável; respostas do checklist correto e lote atômico.
- Evidência verificada pertence a um item; reutilização de ID em outro item conflita.
- Selagem exige pendências resolvidas e classificação completa; retificação preserva origem e não duplica NC referenciada.
- PDF privado preserva conteúdo/hash da revisão confirmada.
- Correção verificada por outra pessoa e sobre o ciclo corrente; reprovação conserva a tentativa anterior.
- Recibo offline recuperável após perda de ACK; Kafka não duplica notificações em replay.
- Atendimento de agenda por ID e indicadores sem duplicação por revisão/foto.

As extensões ainda não implementadas estão explicitamente separadas em features. Não promovê-las a aceites concluídos com base apenas em diagramas.

## Integração frontend — consultas e contratos

- GET /nonconformities exige workFrontId autorizado, aceita responsibleId/status e limit (1–100)/offset (>=0), ordenação aberta_em/id e filtra antes de paginar.
- Detalhe e listagem recuperam cycleId do ciclo ainda aberto; null quando não existe, inclusive após decisão. Outro usuário pode recuperar o ID e verificar o ciclo.
- Respostas HTTP de consultas possuem DTOs explícitos, mantendo os nomes JSON v1. Mapas internos SQL não são contratos HTTP.
- Erros usam code/detail/fieldErrors, inclusive 401/403, JSON inválido e parâmetros inválidos. Validação de corpo informa campo e mensagem sem expor valores enviados.

## Consulta visual de ordens de serviço — 11/12/2026

Referência fornecida: `todas as comparações são de equipamentos.docx`, com sete imagens. A mudança se limita à apresentação de Ordens de serviço; Equipamentos, Home e Radar são referências visuais.

- Inspeções, Tratamento de não conformidades e Últimas ocorrências seguem o mesmo padrão: painel central de até 1250 px, resumos com SVGs e paleta do Radar, busca em cápsula, filtros e registros compactos com relevo discreto. NC e Últimas ocorrências compartilham os totais gerais de registros, abertos e críticos, sem recalcular resumos pela busca.
- Todos os resumos usam preenchimento sólido da paleta do Radar: azul (#2d6193), petróleo (#126c76), âmbar (#a65716) e verde (#22745c), com texto branco. Canceladas mantém neutro (#293b51). Bordas, fundo suave, ícones e progresso dos registros acompanham sua situação. Alertas de impedimento e criticidade continuam explícitos.
- Resumos e rótulos de código, checklist, responsável, início e progresso incluem SVGs decorativos do componente Icone; textos e nomes acessíveis são preservados. Relógio identifica espera por validação e X em círculo identifica cancelamento.
- Os cards dos três painéis ocupam a largura interna disponível, com recuo simétrico de 40 px em desktop, reduzido progressivamente até 16 px em telas pequenas. Padding vertical de 12 px e gaps de 8–10 px reduzem a altura sem ocultar informações. Ícones de equipamentos têm bloco de 44 px; ações continuam com pelo menos 44 px.
- O painel inteiro de registros tem largura máxima de 1250 px, conforme as linhas vermelhas da referência enviada, e fica centralizado na consulta.
- Abas e filtros usam cápsula com indicador deslizante claro, foco visível e navegação por teclado. Busca tem um único contorno de foco na cápsula.
- Busca e situação podem ser combinadas; a quantidade visível é anunciada. Limpar filtros restaura busca e situação da consulta, sem alterar os totais do resumo.
- A altura da consulta acompanha filtragem e troca de seção por `CardResize` existente (600 ms). Movimento reduzido apresenta o resultado imediatamente. Estados vazios continuam permitindo limpar filtros.
- Toda mudança de filtro nos três painéis inicia a rolagem até o fim no próximo quadro de animação, sem aguardar a expansão de 600 ms. O destino é confirmado após a expansão para alcançar o rodapé completo. Inclui busca, situação, equipamento, criticidade e período, mesmo com lista vazia ou mesma quantidade. Montagem e troca de seção não rolam. Movimento reduzido vai ao fim imediatamente. Novos filtros/desmontagem cancelam quadro, timer e listener anteriores; foco permanece no controle.
- Consulta, tratamento, encaminhamento, filtros de equipamento/criticidade/período e permissões existentes são preservados. Nenhuma regra ou contrato HTTP é alterado.
- Layout deve acomodar 320, 390, 768, 1024, 1280 e 1440 px, temas claro/escuro e texto longo sem rolagem horizontal do documento.
- No escuro, os três painéis usam superfície #162637, campos #203448 e bordas #405970. Textos principais permanecem claros; progresso/bordas usam destaques claros por situação, separados dos fundos saturados dos resumos e ícones. Espera usa âmbar, execução petróleo e conclusão verde. Formulário de tratamento e período herdam esses tokens locais, incluindo foco e controles nativos escuros.

## Resumo dos cards e filtros comuns

- Cards iniciam com identificação, situação, criticidade quando existente e ação Mais detalhes. Informações secundárias ficam em expansão no próprio card, com aria-expanded/aria-controls, fechamento pelo mesmo botão e animação de altura. Fechar remove campos ocultos da navegação por teclado.
- Inspeções revelam checklist, responsável, início e observações; NC revela descrição, origem, componente, prazo e evidência. Tratar ocorrência continua disponível e abre o fluxo existente. Possível impedimento de uso permanece sinalizado mesmo no resumo.
- Últimas ocorrências revela responsável, prazo, descrição e evidência, mantendo acesso ao tratamento. A Home conserva seu modo de consulta atual.
- Equipamento/frota, criticidade e período existem nas três abas, combinam com busca/situação e têm estado independente por aba. Limpar filtros restaura todos os critérios da aba atual. Totais gerais e escopo por frente não mudam.
- Em inspeções, criticidade é a maior entre NCs vinculadas pelo código de inspeção (sem NC não corresponde a criticidade específica); período usa a data de início. Opções de equipamento incluem os equipamentos das inspeções autorizadas mesmo sem NC.
- Em NC, período segue a regra já usada em Últimas ocorrências: primeiro evento de histórico, início da inspeção de origem e, na falta desses, prazo. Os limites inicial/final são inclusivos e datas desconhecidas não entram em recorte por período.
