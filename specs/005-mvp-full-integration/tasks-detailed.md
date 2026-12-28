# Tarefas verificáveis — integração completa do MVP

Branch `feature/005-full-mvp-integration`. Estado de execução indicado nas caixas; evidências em [progress.md](progress.md). A elaboração desta documentação não conta como implementação. Dependências por fase no [plano](plan.md); achados no [audit](audit.md); contratos na [matriz](contracts.md). Não há delegação ou paralelismo de agentes implícitos.

Cada tarefa de comportamento exige teste observável antes da produção, falha esperada confirmada, implementação mínima e regressão dos afetados. Caracterização existente basta para refatoração sem mudança de comportamento. Registrar evidência de conclusão no item, incluindo arquivos e testes reais; não marcar apenas porque o código compila.

## Regra obrigatória de cobertura das telas

Revisão de 11/12/2026: mantidos os IDs INT001–INT110 para preservar referências. Acrescentadas UI001–UI040 para explicitar lacunas de tela que antes estavam agrupadas em tarefas genéricas. Total: **150 tarefas**, com estado de execução indicado em cada item. As tarefas UI complementam as INT e devem ser executadas junto da fatia correspondente; não são uma fase opcional posterior.

Uma tela só pode ser encerrada quando cada campo, botão, filtro, indicador, gráfico, tooltip, aba, modal e link tiver fonte e comportamento verificáveis. **Endpoint existente não comprova cobertura da tela.** Não basta conectar um GET que retorna apenas parte dos dados. Criar ou ampliar consulta/comando/DTO/migration quando faltar suporte central, preservando invariantes e responsabilidade dos módulos.

Para cada elemento, registrar em `screen-coverage.md`: ID do elemento; rota/perfil/componente; comportamento; fonte atual; fonte oficial desejada; endpoint e JSON real ou indicação de contrato novo; campos/enums/unidades; filtros/população; tabela ou derivação; tarefa responsável; dependências; teste HTTP e cenário de navegador; estado pendente/implementado/homologado. Um componente pode ter várias linhas. Não marcar cobertura somente pelo nome da página.

Classificar cada elemento como **central**, **local de apresentação** ou **local operacional pendente de sincronização**. Preferência de tema, abertura de modal e animação não precisam endpoint. Rascunho/arquivo/ACK offline precisam garantia local e reconciliação central. Contagens oficiais e fatos compartilhados precisam backend. Nunca apresentar uma fila apenas deste dispositivo como total corporativo.

Não encerrar lacuna removendo o controle, exibindo valor fixo, desligando uma aba, devolvendo coleção vazia fabricada ou anunciando indisponibilidade permanente. Isso exige alteração de escopo aceita pelo usuário. Estados vazios e indisponibilidade por ausência real de base continuam válidos quando vêm do contrato e são testados. Não implementar push/e-mail/APK fora do escopo aprovado para simular cobertura.

| Superfície obrigatória | Lacuna a fechar | Tarefas específicas |
| --- | --- | --- |
| Shell, `/login`, contexto e rotas diretas | Seleção declaratória, IDs reais e invalidação de contexto | UI001–UI003, INT009–INT018 |
| `/` — agenda, prioridades e acompanhamento | Projeções centrais, detalhe navegável e fila local distinguível | UI004–UI007, INT036–INT043, INT082–INT084 |
| `/` — conclusões e análise profunda | Séries/denominadores, NC analisada, ranking e atalhos de período | UI008–UI011, INT082–INT084 |
| `/` — panorama técnico e histórico | Responsáveis por ID, fatos temporais, filtros e calendário | UI012–UI015, INT084 |
| `/radar-metricas` e painéis incorporados | Amostras reais, Pareto, série mensal, R(t), origem e interação | UI016–UI022, INT085–INT090 |
| `/equipamentos` e modais/histórico | Campos completos, referências, totais, estados e comandos | UI023–UI025, INT019–INT028 |
| `/checklist` e `/inspecoes/:inspecaoId/checklist` | Catálogo/versionamento, revisão e persistência completa | UI026–UI028, INT029–INT035, INT044–INT058 |
| `/inspecoes` — gestor, abas e detalhes | Consulta de OS, ocorrência/NC, tratamento e planejamento | UI029–UI031, INT036–INT068 |
| `/inspecoes` — técnico e `/inspecao-campo` | Agenda pessoal, QR, execução real, confirmação e envio | UI032–UI034, INT041, INT055–INT058, INT091–INT099 |
| `/configuracoes`, avisos, documentos e complementos | Efeito real, estado persistido e retorno ao registro de origem | UI035–UI038, INT069–INT081 |
| Todas as superfícies | Integridade cruzada, erros, cobertura sem controles órfãos | UI039–UI040, INT100–INT110 |

As rotas compartilham componentes e possuem variantes por perfil; a matriz não autoriza ignorar um modal porque ele não tem URL própria. Recursos de publicação, administração, PDF, liberação e notificações sem tela completa devem receber a UI mínima necessária às regras já incluídas na spec.

## P0 — Base, decisões e contratos

- [ ] INT001 — Inventariar campos e ações de cada rota React, inclusive modais/abas, confrontando DTO/tabela/endpoint; entregar matriz campo a campo e lista de controles sem efeito. Aceite: nenhuma ação visível sem destino ou decisão explícita.
- [x] INT002 — Consolidar regras observáveis de NA/NC, publicação por técnico, medição por categoria, liberação alta/crítica e reinspeção vinculada, distinguindo respostas aceitas e propostas. Aceite: exemplos de sucesso/recusa registrados antes das tarefas dependentes; ambiguidades relevantes encaminhadas ao usuário. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] INT003 — Fixar mapa de estados de inspeção, revisão, NC, programação, equipamento e documento, com responsáveis/tempos. Aceite: nenhuma tradução ambígua OPEN→concluída; fechamento sem validação genérica do gestor. Evidência: state-model.md, ServiceOrderTest e ServiceOrderApiIT.startsInspectionOnceAndRequiresConfirmedRevisionBeforeCompletion; OPEN/IN_PROGRESS/COMPLETED são estados distintos. A implementação das outras fatias continua nas tarefas próprias.
- [ ] INT004 — Documentar DTOs reais, enums, nulabilidade, erros, paginação e unidades de todas as fatias. Aceite: matriz descreve também o que falta, sem rotas fictícias tratadas como existentes.
- [ ] INT005 — Mapear suporte real do codec sync e idempotência dos comandos HTTP; definir lacunas e versões de protocolo. Aceite: tabela comando/dependência/ID/resultado/replay/conflito.
- [ ] INT006 — Criar roteiro de homologação com usuários/frentes/equipamentos/checklists e >50 registros. Aceite: seed determinístico separado de produção, sem importar exemplos do navegador automaticamente.
- [ ] INT007 — Preparar execução local conjunta Java 25, Node 22, PostgreSQL e Kafka, envs e portas. Aceite: instruções/configuração sobem em ambiente limpo sem credenciais reais versionadas.
- [ ] INT008 — Registrar estratégia de evolução SQL/backfill e dados locais preexistentes; conferir migrations novas após atualizar a base compartilhada. Aceite: nenhum checksum aplicado alterado; exportação de legado prevista; numeração sem colisão com outro desenvolvedor.

## P1 — Backend sem autenticação, ator e transporte

- [x] INT009 — Reproduzir em testes HTTP que rotas dependem de principal JWT e definir contrato de acesso sem Bearer no perfil MVP. Aceite: teste vermelho representa a falha real de integração, não indisponibilidade de ambiente.
- [x] INT010 — Implementar perfil `mvp-no-auth` e seleção exclusiva da cadeia HTTP, sem issuer/JWK. Aceite: operações funcionam sem token nesse perfil e não exigem o perfil `base`.
- [x] INT011 — Implementar fronteira de ator HTTP do ADR 005 e adaptar controllers. Aceite: dois UUIDs produzem autores diferentes; ausência/formato inválido/usuário inativo retornam erro tipado sem NPE; aplicação/domínio não dependem de servlet.
- [x] INT012 — Disponibilizar bootstrap/diretório inicial e perfil operacional dos usuários, com vínculos de frente. Aceite: primeiro acesso consegue selecionar ator sem dependência circular; repetição do bootstrap não duplica cadastros. Evidência: MvpAccessApiIT, migration V13, diretório público somente no perfil MVP e bootstrap opt-in repetido no teste.
- [x] INT013 — Trocar sessão seed por seleção declaratória do ator/perfil/frente. Aceite: trocar ator invalida consultas/rascunhos de contexto; UI não apresenta login seguro fictício; técnico vê sua agenda por UUID.
- [x] INT014 — Corrigir URL-base, proxy, porta, health e comportamento de cookies/CSRF herdados. Aceite: navegador real alcança Spring, não API antiga na porta 8000; env de build e dev documentado. Evidência: runbook.md, frontend/.env.example, MvpBrowserE2E executado com Spring/PostgreSQL reais e Node 22.16.0.
- [x] INT015 — Evoluir cliente HTTP para AbortSignal, headers de paginação, JSON/204/multipart e binário com ator. Aceite: download e lista paginada usam resposta real sem coerções que escondam contrato. Evidência: src/lib/api.test.ts, transporte binário/multipart e headers do contrato Spring; respostas de contexto anterior são descartadas. Consumo desses contratos por cada tela permanece nas tarefas das fatias.
- [x] INT016 — Unificar tratamento web de ApiError, validação por campo, offline, timeout, HTML de proxy e erro técnico. Aceite: erro visível/acionável, sem fallback para fixtures e sem toast de sucesso antes do commit.
- [x] INT017 — Configurar CORS quando aplicável e OpenAPI específico do perfil MVP; expor headers necessários. Aceite: preflight, multipart e paginação funcionam na topologia documentada. Evidência: MvpAccessApiIT testa origem configurada, preflight POST com ator/Content-Type, exposição de paginação e recusa de origem desconhecida; OpenAPI do MVP permanece sem Bearer. CORS é opt-in por HTTP_ALLOWED_ORIGINS.
- [x] INT018 — Provar regressão do perfil autenticado existente. Aceite: anônimo continua recusado fora do MVP e `X-Actor-Id` não troca o ator autenticado; contratos de erro preservados. Evidência: ServiceOrderApiIT.declaredHeaderCannotReplaceAuthenticatedActor e suíte completa Maven.

## P2 — Equipamentos, referências e administração mínima

- [x] INT019 — Migrar contratos síncronos do cadastro para operações assíncronas e DTO central. Aceite: loading/erro/cancelamento não apagam edição e respostas obsoletas não trocam seleção atual. Evidência: cadastro-central-http, conflito-edicao e historico-central cobrem espera do ACK, versão-base, edição preservada e descarte das respostas obsoletas.
- [x] INT020 — Completar schema/DTO/comandos para patrimônio, placa aplicável, série, QR e demais campos reais da tela identificados em INT001. Aceite: round-trip sem descarte; unicidades/normalização testadas no PostgreSQL e backfill explícito. Evidência: V14/V26, ServiceOrderApiIT e MvpBrowserE2E comprovam normalização, unicidade e recuperação dos campos de identificação. Legado conserva NULL onde a origem é desconhecida.
- [x] INT021 — Integrar fabricantes/categorias/modelos/frentes e usuários por UUID, com filtros encadeados. Aceite: nenhuma referência inexistente pode ser salva por nome livre no lugar de ID. Evidência: Cadastro e filtros usam os UUIDs centrais; referências inválidas são recusadas. MvpBrowserE2E comprova fabricantes, categorias, modelos, frentes e usuários nos formulários.
- [x] INT022 — Integrar criação/edição e detalhe de equipamento. Aceite: outro navegador recupera o mesmo cadastro e conflito de versão preserva edição local. Evidência: MvpBrowserE2E confirma cadastro em contexto separado; conflito-edicao preserva a edição e só aceita nova base após escolha explícita.
- [x] INT023 — Completar busca/filtros/ordenação/paginação central de frota conforme tela. Aceite: filtros operam além da primeira página e totais refletem conjunto filtrado. Evidência: MvpBrowserE2E consulta 105 equipamentos, com baixado encontrado na segunda página, filtro central, totais conciliados, ordenação, recarga e retry.
- [x] INT024 — Integrar transferência e histórico de lotação. Evidências em 15/12/2026: ServiceOrderApiIT.concurrentTransfersPreserveOneOpenAllocationAndHistoricalFront comprova duas transações coordenadas, 200/409, uma lotação aberta e frente da OS preservada. Histórico central no detalhe cobre motivo/ator/versão/intervalos; historico-central.test.tsx e MvpBrowserE2E aprovados com ida/volta, consulta e recarga.
- [x] INT025 — Integrar baixa e implementar reativação com motivo/ator/versão. Aceite: não excluir registro para simular baixa; histórico e vínculos preservados. Evidência: ServiceOrderApiIT e MvpBrowserE2E cobrem baixa e reativação com motivo, versão, replay e histórico; equipamento e vínculos são preservados.
- [x] INT026 — Modelar separadamente estados patrimonial, disponibilidade, liberação e operação, conforme regra consolidada. Aceite: contrato/UI não usam único booleano para significados distintos e auditam transições. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] INT027 — Implementar leitura/consulta por QR e fallback manual no fluxo técnico. Aceite: QR aponta a ID real, código desconhecido não abre equipamento de exemplo. Evidência: iniciar-avulsa.test.tsx injeta dispositivo de câmera; MvpBrowserE2E comprova QR válido, desconhecido que limpa escolha e seleção manual com checklist do UUID esperado.
- [x] INT028 — Administração mínima de usuários/frentes/referências e vínculos UUID. Evidência: MvpAccessApiIT cobre gestor/técnico, escopo, replay e rollback; administracao-central.test.tsx cobre ACK perdido, UUID e atualização; MvpBrowserE2E cria frente/usuário, reenvia após commit e associa frente adicional. Contratos centrais e perfil declaratório explícito; verify completo com 78 integrações e suíte web com 413 testes aprovados em 15/12/2026. Ver progress.md.

## P3 — Checklist real e versionamento

- [x] INT029 — Substituir endpoints antigos de formulário/categoria por consultas canônicas. Aceite: nenhuma chamada produtiva a `versoes-checklist` ou `checklist-categorias` sem servidor correspondente. Evidência: consumidores pesquisados; adaptador legado sem consumidor removido; retomada usa service-orders com frente/paginação/contexto. rascunhos-http.test.ts reproduziu incompatibilidade results/revisao_atual e passou no contrato central. Catálogo/publicação e tela permanecem em INT030–INT035.
- [x] INT030 — Completar catálogo consultável para tela de checklist e seleção por equipamento/categoria. Aceite: modelo/grupos/itens/regras/versão chegam do servidor, sem união silenciosa com exemplos.
- [x] INT031 — Integrar publicação e autoria permitida ao técnico conforme regra aceita. Aceite: publicação inválida é rejeitada, replay idêntico não gera versão nova e próxima publicação não altera execução existente.
- [x] INT032 — Tratar rascunho de definição somente na extensão necessária à tela, separado de rascunho de respostas. Aceite: edição não altera conteúdo publicado; status e retomada inequívocos. Evidência: ChecklistCatalogIT (V24/V25, replay, concorrência e SQL direto), testes web de rascunho/conflito e E2E de salvar, recarregar, retomar e publicar.
- [x] INT033 — Mapear condições conforme/NC/NA e justificativas por item para DTOs centrais. Aceite: testes compartilhados demonstram permissões e obrigatoriedades, incluindo observação/foto opcional em conforme. Evidência: ChecklistCompletionTest, ChecklistCatalogIT e ServiceOrderApiIT verificam conforme sem evidência, NA recusado e observação em NC. E2E confirma NA com foto, bloqueio de NC sem observação e preservação da regra histórica.
- [x] INT034 — Unificar carregamento dos formulários administrativo e de campo pela versão da revisão. Aceite: ambos usam os mesmos UUIDs/regras; não há formulário técnico fixo divergente. Evidência: Adaptador compartilhado consulta conteúdo e regras da revisão. carregar-http e MvpBrowserE2E demonstram ordem de grupos, instrução e a mesma versão em sessões de gestor e técnico.
- [x] INT035 — Homologar publicação→equipamento→nova revisão em navegador com API. Aceite: versão nova aparece apenas em novas execuções e referência incompatível falha de modo acionável. Evidência: MvpBrowserE2E publica a próxima versão, preserva o conteúdo da inspeção antiga, abre nova execução com instrução nova e comprova recusa 422 para categoria incompatível.

## P4 — Agenda e planejamento

E4 aprovada em 16/12/2026. Os IDs INT036, INT040, INT042, INT043, UI006, UI031 e UI032 têm evidências do `MvpBrowserE2E`, `SchedulingIntegrationIT` e das regressões de agenda e quadro registradas no [progress.md](progress.md).

- [x] INT036 — Implementar adaptador de agenda central e retirar combinação de exemplos/localStorage da operação. Aceite: reserva do gestor aparece em outra sessão no período correto de Recife.
- [x] INT037 — Integrar criação de reserva por equipamento/técnico UUID e intervalo. O formulário envia os UUIDs e aguarda resposta. ServiceOrderApiIT.concurrentReservationsRejectOverlapAndKeepSeparateIdentities cobre disputa de equipamento. SchedulingIntegrationIT.concurrentReservationsOfDifferentMachinesShareOneInspector cobre o técnico em duas máquinas. Intervalos contíguos são aceitos.
- [x] INT038 — Implementar reprogramação versionada e auditada preservando ID. SchedulingIntegrationIT.concurrentEditsKeepOneVersionAndAllowVersionedUndo comprova uma única edição concorrente, conflito da outra e nova versão ao desfazer. A migration V18 preserva os valores de cada alteração. agendamento-central.test.tsx cobre seleção dos UUIDs após carregamento e envio de equipamento, responsável, checklist, operador, intervalo e motivo.
- [x] INT039 — Implementar pedido de cancelamento pelo técnico e decisão pelo gestor, com motivo e notificação. Evidência: SchedulingIntegrationIT cobre pedido RESERVED, decisão versionada, replay e destinatários com inbox deduplicada; agenda-central.test.tsx/card-agenda-central.test.tsx cobrem formulário e decisão. MvpBrowserE2E + e2e/scheduling-flow.mjs executados com duas sessões, Spring/PostgreSQL reais: pedido conserva reserva, aprovação remove apenas a reserva correta da agenda técnica após recarga. Caixa web completa encerrada na E7/INT078; e7-acceptance.md.
- [x] INT040 — Integrar cancelamento da programação e distinguir cancelamento de ordem iniciada. Aceite: tela confirma efeito central e preserva relação/histórico/versão.
- [x] INT041 — Integrar agenda pessoal por responsávelId e frente, início da execução e atendimento por programaçãoId. Aceite: duas reservas no mesmo dia não se confundem e repetir atendimento não cria segunda OS. Evidência: SchedulingIntegrationIT e MvpBrowserE2E demonstram início, retomada e atendimento pela programação exata, com replay e OS única.
- [x] INT042 — Alinhar planejamento local de manutenção ao escopo de inspeção: rotina manual e ocorrência vinculada a NC. Aceite: nenhuma segunda OS paralela em armazenamento local nem vínculo por descrição.
- [x] INT043 — Homologar agenda→técnico→execução→atendimento, incluindo reprogramação e conflito. Aceite: contador/calendário e detalhes refletem os mesmos IDs após recarga.

## P5 — Inspeção de ponta a ponta

Gate da E5 aprovado em 18/12/2026. Aceites de execução e do offline antecipado estão encerrados conforme e5-acceptance.md e progress.md. UI029 teve o recorte de NC/ocorrência encerrado na E6; os aceites integrais de offline ainda abertos seguem na E11. Ao encerrar a E5 eram 66 concluídos/84 abertos; após a E6 são 80 concluídos/70 abertos.

- [x] INT044 — Completar projeção de lista/detalhe com código, responsável, revisão corrente e dados necessários da tela. Aceite: sem N+1 por linha e sem inventar `revisao_atual` em DTO incompatível.
- [x] INT045 — Implementar transições de início e conclusão no domínio/SQL/contrato conforme INT003. Aceite: horário central, versão e responsável persistidos; conclusão não depende de aprovação genérica do gestor.
- [x] INT046 — Integrar listagem de OS com busca/frente/equipamento/situação/período/ordenação e metadados. Aceite: preservar abas/div/filtros de Jônathas e navegação; >50 registros consultáveis.
- [x] INT047 — Integrar abertura de OS e criação/retomada de revisão com UUID estável. Aceite: clique repetido e ACK perdido recuperam mesma ordem/revisão; erro parcial não deixa UI criar identidades novas sem reconciliação.
- [x] INT048 — Reescrever adaptador de respostas para POST answers e `expectedVersion/responses`. Aceite: teste com JSON real; lote inválido rollback; ID de item pertence à versão publicada.
- [x] INT049 — Integrar conteúdo e pendências centrais, distinguindo progresso e permissão de concluir. Aceite: pendência indica item/ação corretos e formulário não perde edição ao consultar.
- [x] INT050 — Reescrever upload multipart por item com `id/expectedVersion/file` e retorno de revisão. Aceite: PNG/JPEG válidos persistem; tamanho/tipo/bytes inválidos são recusados com mensagem adequada.
- [x] INT051 — Implementar preview/download com Blob e cabeçalho de ator, incluindo recarga e limpeza de URLs. Aceite: bytes recuperados equivalem aos aceitos e nenhuma imagem depende de referência local expirada. Evidência: consultar-evidencia.test.tsx e MvpBrowserE2E demonstram preview, igualdade dos bytes baixados, consulta após recarga e recuperação de falha.
- [x] INT052 — Implementar remoção/substituição de evidência em rascunho, com versão/histórico e preservação de conteúdo selado. Evidência: SchedulingIntegrationIT comprova autorização, versão, concorrência/replay, recibo imutável após selagem, bytes preservados, histórico único e bloqueio SQL de alteração selada. remover-evidencia.test.tsx cobre ACK, conflito, reenvio e seleção do mesmo arquivo. MvpBrowserE2E remove pela tela após perda da resposta já persistida, reenvia sem duplicar, recarrega e envia foto substituta pelo input real; manifesto inclui somente a evidência ativa. Não comprova offline durável nem a jornada completa de campo.
- [x] INT053 — Completar dados da execução: local, operador, observação, identificação e medições aplicáveis. Aceite: tabela/DTO/UI round-trip; regressão de medidor exige correção e dados inválidos não geram sucesso.
- [x] INT054 — Tratar ordem temporal das leituras e empate pelo evento mais recente, com deduplicação por inspeção. Aceite: reenvio idêntico não duplica medição e não usa chegada da rede para reordenar evento indevidamente.
- [x] INT055 — Integrar fluxo técnico de campo ao mesmo caso de uso e revisão reais. Aceite: etapas, câmera/galeria, retomada e confirmação alimentam o banco, sem estado demonstrativo fixo.
- [x] INT056 — Implementar classificação de anomalias e conclusão selar→confirmar→estado de negócio, com recuperação por etapa. Aceite: pendência impede conclusão; replay não duplica NC/outbox; UI anuncia apenas resultado central. Evidência: concluir-inspecao.test.tsx e MvpBrowserE2E demonstram classificação de NC crítica, confirmação, conclusão e retomada do PDF.
- [x] INT057 — Implementar reconciliação de 409 e falha parcial resposta/upload/conclusão. Aceite: conteúdo local preservado, consulta de estado central e escolha explícita; sem retry cego com versão atualizada.
- [x] INT058 — Homologar fluxo gestor/técnico em contextos distintos com API real. Aceite: início visível ao gestor, conclusão recuperável após recarga, fotos/medições corretas e nenhum erro JavaScript sem tratamento.

## P6 — Não conformidades, correção e liberação

Gate E6 aprovado em 26/12/2026. Provas e limitações em [e6-acceptance.md](e6-acceptance.md). UI038 teve os avisos/caixa concluídos na E7; liberação foi preservada. Ver e7-acceptance.md.

- [x] INT059 — Integrar lista/detalhe de NC com IDs/estados/versões/ciclo atuais. Aceite: outro gestor encontra pendências diretamente e recupera cycleId sem depender da resposta de submissão. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] INT060 — Completar filtros centrais de NC/ocorrência exigidos pela UI, busca, período e paginação. Aceite: contagens/totais não dependem apenas de página local nem misturam ocorrência e NC como mesma entidade. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] INT061 — Integrar atribuição/prazo/responsável e retirar autor fixo de composição. Aceite: autor declarado e responsável são usuários provisionados; operação falha não altera histórico local como se tivesse concluído. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] INT062 — Completar registro de ações/evidências da correção e submissão, com congelamento do ciclo. Aceite: resposta permite recuperar material enviado e nova edição indevida é rejeitada. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] INT063 — Integrar aprovação/reprovação com cycleId e expectedVersion. Aceite: outro ator decide, executor não aprova, ciclo antigo falha e reprovação mantém tentativa anterior. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] INT064 — Implementar vínculo explícito NC→reinspeção→resultado e resolução conforme regra consolidada. Aceite: uma resposta conforme em inspeção não relacionada não resolve NC; deduplicação por identidade. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] INT065 — Completar consulta de histórico de NC com ações, decisões, autores e instantes. Aceite: histórico central aparece após nova sessão; não reconstruir fatos por estado atual. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] INT066 — Implementar decisão de liberação/bloqueio com motivo, versão e histórico. Aceite: política alta/crítica validada, resolução de NC não equivale automaticamente a autorização de uso. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] INT067 — Integrar estado operacional às telas de equipamento/inspeção e detalhamento. Aceite: rótulos e fontes centrais consistentes; técnico conclui inspeção mesmo quando equipamento segue bloqueado pela regra. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] INT068 — Homologar NC reprovada→novo ciclo→aprovada e liberação separada. Aceite: contagens e trilha não duplicam NC/correção, incluindo reload e replay. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.

## P7 — Documentos

- [ ] INT069 — Integrar solicitação idempotente de PDF e descoberta do documento pelo detalhe da revisão. Aceite: repetição retorna documento existente; versão não confirmada mostra impedimento real.
- [x] INT070 — Integrar download/preview binário e erro de geração. Aceite: arquivo abre como PDF válido e falha não cria segunda inspeção nem anuncia emissão inexistente. Evidência: concluir-inspecao.test.tsx e MvpBrowserE2E demonstram recusa de HTML, recuperação da emissão, download e conciliação do hash.
- [ ] INT071 — Ajustar template empresarial aos dados do MVP: logo, identificação, local, medições, respostas, fotos/referências, NC, liberação registrada e inspetor. Aceite: amostra revisada com dados reais e texto legível, sem valores fictícios.
- [x] INT072 — Integrar retificação com origem/motivo e preservação de revisão/PDF anteriores. Aceite: abrir documentos antes/depois retorna respectivos hashes e conteúdo preservados. Evidência: E2E executado em 14/12/2026 pela interface, com retry após commit de retificação, edição/confirmação, download histórico e hashes distintos; atendimento conserva PDF original.
- [ ] INT073 — Implementar PDF de programação/agenda requerido no produto, separado de laudo de execução. Aceite: período/equipamento/técnico refletem reserva atual sem apresentar inspeção não realizada como concluída.
- [x] INT074 — Homologar inspeção→confirmação→PDF→retificação em API/navegador. Evidência: MvpBrowserE2E/e2e/scheduling-flow.mjs com Spring/PostgreSQL/Chromium reais cria e confirma a execução pela API, emite PDF, retifica e emite outro PDF com ID/hash distintos. Confere bytes/hash do novo documento pela API e do anterior baixado pela agenda após retificação; vínculo do atendimento conserva o anterior. PdfReportRenderer explicita concordância sem certificado digital. Isso não encerra a UI de preenchimento/retificação e template empresarial (INT055/INT071/INT072/UI037).

## P8 — Notificações

Gate E7 aprovado em 27/12/2026. Encerrados INT075–INT081, UI035–UI036 e o restante de UI038. Relatório e evidências por ID em [e7-acceptance.md](e7-acceptance.md); matriz em 90 concluídos/60 abertos.

- [x] INT075 — Definir eventos/destinatários e destaque de conclusão com NC, atribuição, pedido/decisão e correção. Aceite: matriz fato→origem→destinatário→link→dedupe sem identificar pessoa pelo nome. Evidências do gate em [e7-acceptance.md](e7-acceptance.md).
- [x] INT076 — Completar emissão de eventos faltantes na transação do proprietário. Aceite: rollback não deixa evento órfão; falha após commit mantém outbox recuperável. Evidências do gate em [e7-acceptance.md](e7-acceptance.md).
- [x] INT077 — Habilitar pipeline no ambiente integrado e verificar relay/Kafka/inbox/offset/retry. Aceite: broker parado mantém backlog; replay preserva uma notificação por destinatário/fato. Evidências do gate em [e7-acceptance.md](e7-acceptance.md).
- [x] INT078 — Integrar caixa web, badge, filtros/paginação e links para origem. Aceite: aviso chega ao gestor correto e abre inspeção/NC/programação real, com destaque por severidade. Evidências do gate em [e7-acceptance.md](e7-acceptance.md).
- [x] INT079 — Integrar marcação de leitura e atualização controlada por consulta periódica. Aceite: recarga preserva leitura e mudança de ator cancela/descarta consultas do anterior. Evidências do gate em [e7-acceptance.md](e7-acceptance.md).
- [x] INT080 — Alinhar preferências de avisos e remover promessa de resumo externo sem provedor; persistir centralmente somente preferências efetivamente consumidas. Aceite: cada controle informa seu efeito real; rascunho automático não remove garantia mínima de recuperação. Evidências do gate em [e7-acceptance.md](e7-acceptance.md).
- [x] INT081 — Homologar destinatários, broker indisponível, replay/DLQ e leitura. Aceite: notificação persistida/entregue à caixa/lida são estados distinguíveis; não afirmar push entregue. Evidências do gate em [e7-acceptance.md](e7-acceptance.md).

## P9 — Indicadores e radar

- [ ] INT082 — Mapear cada card/gráfico de home/conclusões/panorama/histórico para população e consulta central. Aceite: fórmula, filtros, unidade, instante de apuração e origem documentados por componente.
- [ ] INT083 — Integrar dashboard existente e completar projeções faltantes. Aceite: agregações antes de paginação da origem, sem multiplicar por anexos/ações e sem incluir exemplos.
- [ ] INT084 — Integrar histórico operacional/frota e conclusões por ID e frente histórica. Aceite: transferência/retificação não reescrevem passado nem duplicam inspeção.
- [ ] INT085 — Implementar formulário real de amostras mensais do radar com causa, quantidade, horas e referência. Aceite: soma das causas validada, UUID idempotente e equipamento/mês único; nenhum cálculo de reparo baseado apenas no tempo aberto da NC.
- [ ] INT086 — Integrar consulta do radar com janela mensal, frente, equipamento e horizonte. Aceite: substituir fonte demonstrativa; Pareto/tabela/resumo/R(t) usam exatamente o mesmo recorte.
- [ ] INT087 — Mapear séries/lacunas/percentuais/status e origem detalhável. Aceite: zeros e null distinguíveis; MTBF/MTTR são razão de somas, R(t)=exp(-t/MTBF), disponibilidade conforme ADR 003.
- [ ] INT088 — Completar filtros de categoria/causa/equipe e comparação de frentes onde a tela os exige, sem alterar população silenciosamente. Aceite: filtro sem suporte não é decorativo e cada gráfico abre a origem correta.
- [ ] INT089 — Definir correção de declaração mensal imutável: preservar recusa existente ou implementar substituição versionada com motivo após decisão explícita. Aceite: nunca sobrescrever amostra nem contar substituta e original juntas; UI explica limitação vigente.
- [ ] INT090 — Homologar conjunto conhecido com cálculos manuais e API real. Aceite: vazios, zero denominador, transferência, múltiplos meses e retificação reconciliam com fonte; sem fixture em totais operacionais.

## P10 — Offline web durável

- [ ] INT091 — Implementar preparação/download das atribuições, equipamentos, versões e revisões necessários ao técnico. Aceite: snapshot tem IDs/versões e limite de escopo operacional; não depende de buscar exemplos offline.
- [x] INT092 — Implementar armazenamento durável de edição, blobs e fila com transação local. Aceite: reiniciar navegador preserva conteúdo/arquivo/operação; quota/indisponibilidade de armazenamento gera aviso e bloqueia falsa garantia de salvamento.
- [x] INT093 — Implementar identidade de dispositivo e operações imutáveis com UUID/base/dependências. Aceite: mesmo ID/corpo recupera ACK, corpo diferente conflita; trocar ator não mistura filas.
- [ ] INT094 — Implementar processamento ordenado e retomável de criação/respostas/fotos/selagem/confirmação pelos comandos efetivamente suportados. Aceite: ampliar codec/backend apenas quando necessário, preservando versão de protocolo e resultados anteriores.
- [ ] INT095 — Persistir ACK apenas depois do resultado central e reconciliar perda de resposta. Aceite: falha após commit e reinício não duplicam ordem, revisão, evidência ou NC.
- [x] INT096 — Implementar tela/estado de sincronização com pendências, falha transitória, rejeição e conflito. Aceite: conteúdo conflitante exportável/recuperável e resolução explícita, sem sobrescrita automática.
- [ ] INT097 — Implementar abertura offline da aplicação preparada e atualização de cache compatível com fila persistida. Aceite: recarregar sem rede funciona; nova versão não apaga rascunhos/blobs em trânsito.
- [ ] INT098 — Implementar retenção/limpeza de ACK e blobs sem referências, respeitando janela suportada definida no contrato. Aceite: limpeza não apaga arquivo pendente nem recibo necessário para deduplicação.
- [ ] INT099 — Homologar perda de conexão, encerramento, quota, reconexão, ACK perdido e conflito em navegador real. Aceite: dados conferidos na API/PostgreSQL após sincronizar; distinguir rascunho local de inspeção concluída centralmente.

## P11 — Homologação e entrega profissional

Pré-requisito de encerramento: concluir também as tarefas UI da seção seguinte e anexar a matriz de cobertura. A homologação não pode começar e terminar apenas pela rota do fluxo feliz.

- [ ] INT100 — Retirar fontes demonstrativas do modo operacional e verificar grafo/composição/armazenamento. Aceite: modo demo isolado e identificado; nenhum fallback por indisponibilidade altera população real.
- [ ] INT101 — Revisar toda ação visível, inclusive configurações, exportação, exclusão, desfazer e navegação direta. Aceite: ação funcional ou limitação explícita coerente com escopo; nada confirma efeito inexistente.
- [ ] INT102 — Criar suíte E2E versionada com frontend/API/PostgreSQL/Kafka reais e fixtures isoladas. Aceite: gestor/técnico em sessões distintas percorrem AC01–AC17; mocks de transporte não contam como prova integrada.
- [ ] INT103 — Executar matriz de falhas 400/404/409/413/415/500, API/broker indisponíveis, duplo clique e resposta fora de ordem. Aceite: sem perda silenciosa, duplicidade ou exceção JavaScript não tratada.
- [ ] INT104 — Executar regressão visual e acessibilidade de interação em desktop/tablet/celular, claro/escuro. Aceite: preservar cadastro/checklist de Gleidson, listagem/filtros de Jônathas, foco/teclado/toque e ausência de overflow relevante.
- [ ] INT105 — Criar pipeline integrado de verificação backend/frontend/E2E. Aceite: Java 25/Node 22 fixados, migrations e arquitetura verificadas; relatório diferencia teste local de workflow remoto.
- [ ] INT106 — Preparar build/deploy web+API, proxy/TLS conforme ambiente, envs e health/readiness de dependências. Aceite: URL de homologação usa API correta e recursos SPA funcionam em navegação direta.
- [ ] INT107 — Instrumentar correlação de requisição, logs sem conteúdo sensível/bytes e visibilidade de backlog/falha de sync. Aceite: falha observada no navegador pode ser localizada no processamento central.
- [ ] INT108 — Ensaiar backup/restauração em banco separado e documentar recuperação de imagens/PDF/histórico/outbox. Aceite: abrir os arquivos restaurados e validar hashes; sem prometer RTO/RPO não medidos.
- [ ] INT109 — Atualizar OpenAPI, guias de execução, modelo SQL/DBML e documentação de regras/limitações. Aceite: contratos implementados correspondem ao banco, ao web e ao perfil sem autenticação; links válidos.
- [ ] INT110 — Fechar matriz AC01–AC17 com evidências, pendências e relatório de entrega. Aceite: gates relevantes passam; tarefas não executadas continuam abertas. Preparar segregação de commits por fatia para quando solicitados, sem push implícito.

## Complemento obrigatório — lacunas por tela e interação

### Inventário, shell e contexto operacional

- [ ] UI001 — Criar `screen-coverage.md` por inspeção de `App.tsx`, composição, páginas, componentes e handlers alcançáveis; incluir abas, modais, query strings e perfis, não apenas rotas. **Entrega:** inventário enumerado e proprietário de cada dado/ação. **Aceite:** toda fonte de exemplo/local e toda chamada HTTP produtiva têm destino/tarefa explícitos. Dependências: INT001, INT004; executar em P0.
- [x] UI002 — Cobrir shell e seleção operacional: nome/perfil reais, frente ativa, mudança de ator, saída, rotas diretas e redirecionamento `/manutencao`. **Backend:** diretório necessário, sem autenticação no perfil MVP. **Aceite:** nomes fixos como a saudação “Rafael Martins” são substituídos pelo ator escolhido; mudança de contexto não mostra dados da sessão anterior. Dependências: INT011–INT014.
- [ ] UI003 — Definir invalidação e atualização após cada comando em todas as telas consumidoras. **Entrega:** mapa comando→consultas afetadas, com cancelamento de resposta antiga. **Aceite:** gravar em equipamento/agenda/inspeção/NC atualiza detalhe, lista e indicadores sem depender de evento `storage`; outra sessão recupera o estado central. Dependências: INT015–INT016; aplicar em cada fatia.

### Home — pendências, agenda e registros locais

- [ ] UI004 — Implementar projeção dos cards “NC críticas abertas”, “correções com prazo vencido” e “inspeções em execução”. **Backend:** população, estado corrente, criticidade, prazo, início central, frente histórica e instante de apuração. **Aceite:** cada card reconcilia com a lista de origem sob o mesmo filtro; NC resolvida não entra em aberta e inspeção iniciada é recuperável sem rascunho local. Dependências: INT045, INT059–INT060, INT082–INT083.
- [ ] UI005 — Integrar “Ocorrências prioritárias”, filtros todas/críticas/atrasadas, ordenação e “ver todas”. **Backend:** retornar IDs de NC/ordem/equipamento, prioridade, prazo, responsável e situação; completar consulta se dashboard não fornecer. **Aceite:** clique abre o registro exato, inclusive por query string e em nova aba, sem correspondência por código/nome. Dependências: INT060, INT065, INT083.
- [x] UI006 — Integrar `CardAgenda` e ações de agendamento oferecidas pela home e por ocorrências. **Backend:** referências, reserva e vínculo explícito de NC quando aplicável. **Aceite:** salvar atualiza calendário e agenda do técnico; origem ocorrência/rotina e IDs sobrevivem à recarga; erro não fecha modal como se tivesse salvo. Dependências: INT036–INT043.
- [ ] UI007 — Implementar card “confirmações locais sem envio” e região “registros no dispositivo” com fonte na fila durável. **Backend/local:** distinguir aguardando envio, recebido, rejeitado e conflito; contagem local não entra em conclusões oficiais. **Aceite:** ACK reduz pendência apenas após persistência, link abre rascunho correto e texto deixa de afirmar envio indisponível quando implementado. Dependências: INT091–INT099.

### Home — conclusões, correção e análise profunda

- [ ] UI008 — Criar/adequar consulta central de `AnaliseConclusoes`: pontos por dia, rótulo/data, concluídas, não executadas, com NC, NC identificadas, NC analisadas, taxa e detalhamento por executor. **Backend:** especificar o que significa “analisada”, população e denominador antes de codificar. **Aceite:** todos os campos consumidos por `PainelConclusoes` têm correspondência real; não equiparar revisada/resolvida/submetida sem regra explícita. Dependências: INT002–INT004, INT082–INT083.
- [ ] UI009 — Apurar “não executadas” pela programação vinculada à OS, com cancelamento/reprogramação e fechamento do dia definidos. **Backend:** consulta central usa programaçãoId, não frota+data. **Aceite:** duas reservas do mesmo equipamento no dia são distintas; atendimento fora da data e programação cancelada obedecem população documentada; ausência de agenda não retorna zero fabricado. Dependências: INT041, UI008.
- [ ] UI010 — Integrar gráfico de correção e análise por executor/período, com detalhes dos valores exibidos em tooltip/seleção. **Backend:** numerador, denominador, IDs e situação de NC de origem. **Aceite:** total/taxa por ponto e total do período conciliam sem média de percentuais nem multiplicação por ações/fotos; razão sem base retorna null. Dependências: UI008–UI009, INT063–INT065.
- [ ] UI011 — Implementar “Análise profunda / aparelhos com mais NC”: ranking por equipamentoId, categoria, inspeções concluídas, NC, última conclusão e origem. **Backend:** filtros hoje/ontem/semana/mês/bimestre/trimestre/semestre/personalizado, frente e categoria conforme população consolidada. **Aceite:** ranking completo não depende da primeira página, empate é estável, nomes iguais não fundem equipamentos e “mostrar correção” usa o mesmo recorte. Dependências: UI008–UI010, INT088.

### Home — panorama e históricos

- [ ] UI012 — Criar projeção central de `PanoramaTecnicos` para AGENDADA/EM_EXECUCAO/FINALIZADA, com técnicoId, equipamentoId, programaçãoId/ordemId, início/conclusão e frente. **Aceite:** preservar semântica dos avisos e navegação, retirar estado genérico AGUARDANDO_VALIDACAO quando incompatível com regra aceita; homônimos não misturam agendas. Dependências: INT003, INT041, INT045, INT083.
- [ ] UI013 — Integrar `PainelHistorico` com eventos centrais de cadastro, alteração, baixa/reativação, NC, correção e inspeção. **Backend:** filtros de período/frente/equipamento/categoria/tipo, ator, instante, identificação e destino. **Aceite:** outro navegador obtém a mesma trilha, paginação preserva ordenação e nenhuma observação local é apresentada como auditoria central. Dependências: INT024–INT026, INT065, INT084.
- [ ] UI014 — Implementar consulta do calendário histórico de frota por mês/semana/ano e eventos pontuais/intervalos. **Backend:** dados de cadastro/lotação, inspeção, programação e intervenção/oficina quando houver fato real correspondente. **Aceite:** início/fim e frente histórica corretos; não inferir tempo de oficina do tempo aberto de NC; ausência de base fica explícita e não produz intervalo fictício. Dependências: INT024, INT042, INT084.
- [ ] UI015 — Uniformizar dias/períodos da home, conclusões e históricos em `America/Recife`, inclusive utilitários legados que usam outro fuso. **Backend/frontend:** converter fim inclusivo de formulário em fim exclusivo de consulta. **Aceite:** meia-noite, virada de mês/ano e atalhos compartilham população; não chamar a API com janela inválida ou exibir resposta anterior como atual. Dependências: INT004, UI008–UI014.

### Radar — cada painel, série e detalhamento

- [ ] UI016 — Centralizar contexto de consulta do radar em frenteId/equipamentoId/período/horizonte; compartilhar resultado entre resumo, Pareto e confiabilidade. **Aceite:** retirar datas jan–jun 2026 e origem demonstrativa fixas, exibir período/fórmula/basis/apuradoEm/amostra reais e não executar três populações diferentes por nome de equipamento. Dependências: INT085–INT087.
- [ ] UI017 — Completar entrada de amostras mensais para todos os dados necessários aos painéis: operação, reparo, falhas resolvidas, causas/quantidades e referência. **Backend/UI:** consulta de origem e tratamento de mês já registrado. **Aceite:** radar utilizável sem INSERT manual nem fixtures; declarações não são apresentadas como fatos automaticamente medidos. Dependências: INT085, INT089.
- [ ] UI018 — Integrar Pareto por causa e por equipamento: quantidade, percentual individual/acumulado, total, ordenação, empates, barras, linha e tabela. **Backend:** retornar os agregados necessários ou completar projeção existente. **Aceite:** mesmo conjunto filtrado em gráfico/tabela; zero falhas não gera NaN; o limite de grupos exibidos não altera o denominador. Dependências: INT086–INT087.
- [ ] UI019 — Preservar seleção de grupo/teclado/tooltip e resumo “grupos até atingir 80%”. **Backend/UI:** IDs/referências estáveis e detalhamento das amostras que compõem a seleção. **Aceite:** acumulado usa precisão definida, ranking não impõe regra 80/20 artificial e mudar filtro limpa seleção incompatível. Dependências: UI018.
- [ ] UI020 — Integrar série mensal e tabela de MTBF/MTTR/disponibilidade, seleção de indicador e mês. **Backend:** totais por mês incluindo lacunas, status de disponibilidade e sourceIds. **Aceite:** cards agregados usam razão de somas, tabela e tooltip coincidem com série; mês ausente, zero falhas e zero horas são casos distintos. Dependências: INT087, UI016.
- [ ] UI021 — Integrar curva R(t), eixo/unidade/horizonte, amostra e hipótese de taxa constante. **Backend:** suportar pontos/horizontes necessários à curva atual ou contrato explícito de projeção visual com parâmetros centrais versionados; não criar nova fórmula operacional no cliente. **Aceite:** R(0)=1 quando há MTBF válido, curva em [0,1], monotônica e null sem base; tooltip/curva/card conciliam. Dependências: INT087, UI020.
- [ ] UI022 — Implementar detalhamento até amostra e origem para resumo/Pareto/série/R(t), com navegação de retorno mantendo filtro. **Backend:** consulta por sourceId e filtros ainda faltantes de categoria/causa/equipe quando exigidos. **Aceite:** nenhum link aponta a registro demonstrativo; cálculos manuais em conjunto conhecido cobrem todos os painéis e o texto sobre recorte do Pareto corresponde ao comportamento real. Dependências: INT088–INT090, UI018–UI021.

### Frota e checklist

- [x] UI023 — Confrontar cada input do formulário/detalhe de equipamento com DTO e tabela: frota, patrimônio, placa, série, QR, fabricante, categoria, modelo, frente, datas e campos adicionais encontrados. **Aceite:** nenhum campo salvo só no navegador, nenhum alias divergente (`numero_serie`/`numeroSerie`) perde dado; lista/detalhe recuperam a mesma representação central. Dependências: INT020–INT022. Evidência: O formulário e a ficha usam a projeção central e preservam os identificadores, incluindo QR, ano e código interno. Data de entrada sem origem continua não informada.
- [x] UI024 — Integrar resumos/contagens da frota, filtros encadeados, chips e limpar filtros ao conjunto central completo. **Backend:** opções e totais com semântica documentada quanto a filtros ativos. **Aceite:** >50 itens, equipamento baixado, filtro sem resultado e mudança de referência cobertos; count do card não usa tamanho da página. Dependências: INT021, INT023. Evidência: Filtro por UUID de modelo, chips, totais para 105 itens, baixa na segunda página, consulta vazia e retry foram verificados no navegador.
- [x] UI025 — Integrar modais e histórico de editar/transferir/baixar/reativar e estado operacional. **Aceite:** cancelar modal não grava, confirmação usa versão, conflito preserva conteúdo, motivo e histórico consultáveis; não excluir equipamento para simular baixa. Dependências: INT024–INT027, UI023. Evidência: Edição versionada, cancelamento, conflito preservado, lotação, baixa, reativação e operação/disponibilidade auditadas. Liberação tem aceite próprio em E6.
- [x] UI026 — Cobrir seleção de equipamento/categoria/modelo de checklist, grupos, perguntas, instruções e regras de foto/observação/NA. **Backend:** completar consulta necessária à UI sem forçar IDs inventados de exemplo. **Aceite:** toda informação visual vem da versão correta e opções encadeadas não habilitam checklist incompatível. Dependências: INT029–INT034. Evidência: Seleção encadeada por UUID filtra modelos homônimos e consulta somente checklists compatíveis. Instruções e regras vêm da versão da revisão. iniciar-avulsa, carregar-http e MvpBrowserE2E.
- [x] UI027 — Integrar indicadores de progresso/pendência/salvamento e alternador local/servidor de checklist. **Backend/local:** modo local representa rascunho pendente, não segunda inspeção independente. **Aceite:** alternar modo preserva UUID/versão/respostas, deixa origem visível e não declara gravação central sem ACK. Dependências: INT047–INT051, INT057, INT092–INT096.
- [ ] UI028 — Cobrir abrir inspeção por URL, somente leitura de revisão selada, retomada e retificação. **Aceite:** página administrativa e campo exibem o mesmo conteúdo persistido; ID inexistente tem 404 tratável, pergunta arquivada continua recuperável na revisão histórica. Dependências: INT034–INT035, INT047–INT049, INT072.

### Inspeções, NC e agenda do técnico

- [x] UI029 — Cobrir abas de OS, ocorrências e NC da listagem do gestor, incluindo busca, filtros, períodos, badges, totais, detalhe e links de origem. **Backend:** projeções específicas para conceitos distintos e metadados de paginação. **Aceite:** manter estrutura visual e filtros atuais, consulta por URL reproduz seleção e nenhuma aba usa apenas histórico de uma OS para descobrir todos os registros. Dependências: INT044–INT046, INT059–INT060. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] UI030 — Cobrir painel de tratamento de NC: responsável/prazo, ação, evidência, submissão, decisão, ciclo e histórico. **Backend:** completar campos e comandos ausentes. **Aceite:** controles refletem estado corrente, submissão congela conteúdo, outra sessão revisa cycleId atual, correção falha não registra resolução local. Dependências: INT061–INT068. Evidência de encerramento: [aceite E6](e6-acceptance.md), com testes API/PostgreSQL/web/E2E.
- [x] UI031 — Cobrir modais/quadro/calendário de planejamento incorporados às telas, seleção de equipe e desfazer/edição. **Backend:** consulta de responsáveis e disponibilidade, rotina/ocorrência e vínculos de intervenção/programação. **Aceite:** remover mantenedores/ordens fixos; abrir o mesmo item por calendário ou tabela mantém identidade, datas e regras. Dependências: INT036–INT043.
- [x] UI032 — Cobrir agenda pessoal do técnico com período, estados, equipamento, duração e ações executar/solicitar cancelamento. **Backend:** consulta por UUID do responsável, sem filtragem por nome. **Aceite:** agenda do usuário selecionado é recuperável em outro dispositivo e evento cancelado/reprogramado não permanece executável por estado obsoleto. Dependências: INT039–INT041, INT045.
- [x] UI033 — Cobrir cada etapa de campo: identificação/QR/manual, local/operador, medições, respostas, fotos, ocorrências, revisão e confirmação. **Backend:** persistir e devolver os campos obrigatórios de cada etapa. **Aceite:** sair/retomar preserva progresso e bytes; validação central aponta etapa/item; finalizar não é apenas alterar flag no cache. Dependências: INT027, INT048–INT056.
- [ ] UI034 — Cobrir retorno da confirmação, consulta de envio/conflito e ação de retomar execução pendente. **Aceite:** distinguir confirmado local, recebido central, concluído e PDF disponível; técnico não navega para dashboard administrativo para recuperar seu próprio rascunho. Dependências: INT013, INT055–INT058, INT095–INT099, UI007.

### Configurações, avisos e documentos

- [x] UI035 — Revisar abas Usuário/Inspeções/Sistema e ações salvar/restaurar padrão das configurações. **Backend/local:** nome/perfil vêm do diretório; tema permanece preferência visual; preferências com efeito central têm persistência por ator. **Aceite:** cada toggle descreve efeito real, salvar/restaurar não anuncia operação remota inexistente e preferências de ator anterior não vazam de contexto. Dependências: INT012–INT013, INT080. Evidências do gate em [e7-acceptance.md](e7-acceptance.md).
- [x] UI036 — Entregar efeito funcional de “avisos no sistema” e “resumo de inspeções” no canal interno do MVP. **Backend:** definir consulta/resumo/destinatários e consumo da preferência, sem exigir e-mail/push externo. **Aceite:** ligar/desligar tem efeito demonstrável no canal definido sem apagar histórico e resumo reflete registros centrais, não somente uma flag salva. Dependências: INT075–INT081, UI035. Se a intenção do controle exigir outro canal, registrar decisão antes da implementação. Evidências do gate em [e7-acceptance.md](e7-acceptance.md).
- [ ] UI037 — Completar pontos de entrada visuais de PDF, confirmação, emissão anterior e retificação no detalhe de inspeção/agenda. **Aceite:** botão consulta estado real de emissão e abre documento correto com ator; download indisponível mostra causa/retomada, não link fictício. Dependências: INT069–INT074.
- [x] UI038 — Completar UI mínima de liberação/bloqueio e caixa de notificações onde ainda não há tela funcional. **Backend:** contratos previstos na spec com consulta e comandos. **Aceite:** decisão/aviso pode ser realizado e consultado pelo web sem SQL/Postman; links levam ao registro e liberação continua separada de conclusão. Dependências: INT066–INT068, INT078–INT079. Recorte de liberação concluído na E6 e caixa/avisos concluídos na E7. Evidências do gate em [e7-acceptance.md](e7-acceptance.md).

### Fechamento de cobertura

- [ ] UI039 — Executar conciliação cruzada por registro: lista→detalhe→home→histórico→gráfico→PDF→notificação. **Aceite:** mesma inspeção/equipamento/NC e frente histórica em todos, após transferência/retificação/cancelamento; totais não variam por paginação e somente fatos centrais confirmados participam dos indicadores oficiais. Dependências: todas as tarefas UI funcionais e INT102.
- [ ] UI040 — Auditar novamente controles e fontes após integração e fechar `screen-coverage.md`. **Aceite:** toda linha tem tarefa/teste/evidência, nenhuma lacuna operacional sem suporte central, nenhuma fixture nos totais, nenhum controle órfão. Exceção somente com decisão explícita de escopo; funcionalidades pendentes não podem ser declaradas prontas. Dependências: UI001–UI039, INT100–INT109; bloqueia INT110.

## Evidência mínima por tela

Para encerrar cada grupo UI, anexar requisições/respostas reais de consulta e comando, cenário com dados conhecidos no PostgreSQL, navegação por outra sessão, recarga, conjunto vazio real, validação, conflito/falha pertinente e teste E2E versionado. Para gráficos, anexar conciliação manual de numerador/denominador/recorte e origem; screenshot isolado não comprova cálculo. Para efeito somente visual, interação em navegador é a evidência adequada e endpoint não é exigido.

AC13 exige UI004–UI022 e UI039, além de INT082–INT090. AC15 exige filtros específicos de cada grupo UI. AC16 exige UI001–UI040 e a matriz de falhas. A matriz abaixo preserva as referências originais e deve ser lida junto desses complementos.

## Cobertura dos aceites

| Aceite | Tarefas principais |
| --- | --- |
| AC01 | INT007–INT018 |
| AC02 | INT019–INT028 |
| AC03 | INT029–INT035 |
| AC04 | INT036–INT043 |
| AC05 | INT044–INT055, INT058 |
| AC06 | INT048–INT049, INT057 |
| AC07 | INT050–INT052, INT057 |
| AC08 | INT045, INT047, INT056–INT058 |
| AC09 | INT059–INT065, INT068 |
| AC10 | INT026, INT066–INT068 |
| AC11 | INT069–INT074 |
| AC12 | INT075–INT081 |
| AC13 | INT082–INT090 |
| AC14 | INT005, INT091–INT099 |
| AC15 | INT015, INT023, INT046, INT060, INT078, INT088 |
| AC16 | INT016, INT057, INT100–INT104 |
| AC17 | INT102, INT105–INT110 |
