# Entregas MVP — integração FLAPA

## Checkpoint atual — 27/12/2026, pausa solicitada durante a E7

**E1–E6 aprovadas; E7 parcial e pausada a pedido do usuário.** Matriz preservada em **80 de 150 IDs concluídos e 70 abertos**. Nenhum ID adicional foi encerrado. Onda 1 ainda exige concluir E7; Onda 2 começa em E8.

Implementados nesta retomada: V34, preferências centrais privadas/versionadas, caixa HTTP com filtros/paginação/contagens, leitura preservada, resumo central; eventos de abertura/tratamento de NC e conclusão com destinatários UUID; envelope de outbox e proteção de identidade no replay. Frontend inclui caixa, badge, filtros por URL, origem de programação e configurações por papel/contexto. São incrementos parciais; não equivalem ao gate E7.

Verificado: 6 integrações selecionadas (NotificationIntegrationIT e cenário de avisos da agenda), 23 testes web/3 arquivos, tipagem, build e lint/arquitetura (385 arquivos). Logs e limitações em [progress.md](progress.md). Verify completo, suíte web completa e E2E Kafka/navegador da E7 não foram executados.

**Retomar pela auditoria dos eventos residuais e integração da caixa:** completar matriz fato/origem/destinatário/link/dedupe, incluindo liberação/bloqueio, documento e conflitos conforme escopo; revisar compatibilidade dos eventos legados sem recipientIds; validar consulta periódica, troca de ator, falhas das configurações, origem da programação e efeito dos toggles. Depois provar broker indisponível, replay/DLT e ordem/commit da inbox, executar o gate completo e encerrar somente os aceites comprovados. Ver [prompt de continuidade](e7-handoff.md).

V1–V33 preservadas. V34 nova foi aplicada nos bancos de teste e no preview persistente; ajustes de schema devem evoluir por nova migration. `package-lock.json` não rastreado da raiz é preexistente e fica fora dos commits. Somente commits locais, sem push. O preview local continua em 127.0.0.1:5173 (frontend), 127.0.0.1:8090 (backend), com banco próprio em target/mvp-preview-postgres. Seleção operacional por usuário/frente; senha individual continua fora do MVP (ADR005).

Branch feature/005-full-mvp-integration. Reorganização autorizada em 13/12/2026 pela execução do [superprompt](../../docs/mvp-integration-superprompt.md). O acompanhamento principal usa nove features e três entregas por feature. Cada checkbox corresponde a um resultado pelo fluxo completo.

O [detalhamento original](tasks-detailed.md) preserva os aceites INT/UI. A [matriz](task-mapping.md) cobre os 150 IDs, com dependências, base existente e trabalho residual. O estado atual é de **80 aceites concluídos e 70 abertos**. Consulte [plano](plan.md), [contratos](contracts.md), [cobertura](screen-coverage.md) e [progresso](progress.md).

## Ordem obrigatória E1–E12

Onda 1 corresponde a E1–E7. Encerrar cada entrega com testes e evidências antes da próxima. Onda 2 corresponde a E8–E12 e depende da primeira onda validada. Os agrupamentos MVP abaixo preservam a rastreabilidade anterior.

### E1 — Contexto real, invalidação e erros globais

- [x] Isolar rascunhos de checklist, revisão e campo por ator/frente e recuperar conteúdo ao retornar ao contexto.
- [x] Exibir mensagens de validação por campo, preservar erros tipados e descartar respostas de contextos anteriores.
- [x] Apresentar ator e frente em celular, com teste em Chromium a 390 px.
- [x] Publicar invalidação após ACK e atualizar consultas centrais de inspeções, agenda e planejamento, preservando o formulário e a confirmação.

UI003 permanece transversal. Cada entrega proprietária deve ligar e conciliar seus consumidores, incluindo indicadores/histórico em E9, antes de encerrar esse ID.

IDs absorvidos — INT013, INT016, UI002, UI003.

### E2 — Frota, referências, estados e QR

- [x] Cadastro assíncrono, UUIDs de referências, filtros/totais acima de 50, lotação concorrente, baixa/reativação e QR com entrada manual.
- [x] Disponibilidade e operação independentes com motivo, versão, histórico e legado sem estado declarado.

**Gate aprovado em 16/12/2026.** A inspeção por QR oferece entrada manual em todos os navegadores e câmera onde suportada. INT026 foi encerrada com a decisão de liberação validada na E6. Ver [progress.md](progress.md).

IDs absorvidos — INT019–INT028, UI023–UI025.

Investigar os contratos aplicados e as decisões em docs/specs antes de ampliar campos ou constraints. A migration V14 conserva série única globalmente. O usuário orientou usar a documentação existente e concluir as INT da E1 antes desta investigação.

Incremento 15/12/2026: histórico central de lotações/auditoria ligado ao detalhe (INT024/UI025), com TDD, 410 testes web e E2E real aprovados. Decisão dos campos opcionais registrada na spec e na consolidação. E2 permanece aberta para os demais aceites; evidências em progress.md.

INT024 concluída em 15/12/2026: concorrência real de lotação e histórico pela tela comprovados. Ano/código interno opcionais implementados em V26; evidências no progresso. UI025 e E2 conservam aceites residuais.

INT028 concluída em 15/12/2026: administração central de frentes, usuários e vínculos pela tela, com autorização, replay após perda de ACK e atualização das referências. Verify completo (78 integrações), 413 testes web e navegador real aprovados; ver progress.md.

### E3 — Checklist administrativo e de campo

- [x] Conforme/NC/NA, obrigatoriedades e publicação até nova execução, preservando versões anteriores. Gate aprovado em 16/12/2026.

IDs absorvidos — INT002 (NA/NC/publicação), INT033–INT035, UI026.

### E4 — Agenda e planejamento

- [x] Calendário, quadro e modais pelos mesmos IDs, origem NC, agenda pessoal e cancelamento distinto de OS iniciada. Gate aprovado em 16/12/2026. Evidências de navegador, integração e regressões em [progress.md](progress.md).

IDs absorvidos — INT036, INT040, INT042–INT043, UI006, UI031–UI032.

### E5 — Execução da inspeção

- [x] Lista acima de 50, respostas em lote, arquivos, medidores, campo e reconciliação 409/falha parcial.
- [x] Offline antecipado necessário à UI027: mesma OS/revisão, transação IndexedDB, fotos/preparação/fila, recibos, reinício sem rede e resolução explícita.

**Gate aprovado em 18/12/2026.** 458 testes web, build/lint/arquitetura, 60 Surefire + 85 integrações e E2E central/offline aprovados. Ver [aceite](e5-acceptance.md) e [progresso](progress.md).

IDs encerrados nesta entrega/antecipação: INT044–INT049, INT055, INT057–INT058, UI027, UI033, INT092–INT093 e INT096. INT050–INT054 e INT056 foram preservados. INT002 e UI029 foram posteriormente encerradas na E6 com liberação/reinspeção e ocorrência/NC. INT091/INT094–INT095/INT097–INT099 seguem parciais na E11 conforme seus aceites integrais. Estado ao encerrar E5: 66 concluídos/84 abertos; após E6: 80 concluídos/70 abertos.

### E6 — Correção, reinspeção e liberação

- [x] NC central, atribuição, ciclos congelados, decisão independente, reinspeção vinculada e política alta/crítica.

**Gate aprovado em 26/12/2026.** Correção e liberação separadas, concorrência, SQL direto, histórico autorizado e recuperação de ACK validados. Ver [aceite E6](e6-acceptance.md).

IDs encerrados — INT002, INT026, INT059–INT068, UI029–UI030. UI038 tem liberação concluída e continua parcial pelos avisos da E7.

### E7 — Notificações e configurações

- [ ] Outbox/Kafka/inbox, caixa com paginação/leitura/origem e preferências de efeito real.

**Parcial e pausada em 27/12/2026.** Backend/caixa/preferências e primeiros testes implementados; falta homologação integral. Checkpoint detalhado no início deste arquivo e em progress.md.

IDs absorvidos — INT075–INT081, UI035–UI036, UI038 (avisos).

### E8 — Documentos e acesso às revisões

- [ ] Descoberta idempotente, laudo empresarial, PDF separado de programação e leitura/retificação por URL.

IDs absorvidos — INT069, INT071, INT073, UI028, UI037.

### E9 — Home, conclusões e históricos

- [ ] Consultas centrais, programacaoId, executor, ranking completo e frente histórica.

IDs absorvidos — INT082–INT084, UI004–UI005, UI008–UI015.

### E10 — Radar

- [ ] Amostras mensais, correção/imutabilidade, Pareto, séries, R(t) e origem.

IDs absorvidos — INT085–INT090, UI016–UI022.

### E11 — Continuidade offline

- [ ] Snapshot, edição/blobs/fila duráveis, dispositivo, ACK, conflitos, cache seguro e retomada.

IDs absorvidos — INT005, INT091–INT099, UI007, UI034.

### E12 — Homologação e operação

- [ ] Cobertura de controles, AC01–AC17, falhas, acessibilidade, CI/deploy e restauração com hashes.

IDs absorvidos — INT001, INT004, INT006–INT008, INT100–INT110, UI001, UI039–UI040.

INT013, INT016 e UI002 encerradas com testes e evidências. Base comum E1 validada. UI003 conserva os aceites transversais por consumidor. Base já validada em [progress.md](progress.md). Os aceites anteriores permanecem preservados na [matriz](task-mapping.md).

## Marco A — operação online integrada

### MVP01 — Preparar a operação

Acesso declaratório, catálogo, frota e publicação existentes. Completar as telas e regras residuais. Esforço alto.

Dependências — MVP09 transversal.

- [ ] Contexto e referências por ator/frente, invalidação e tratamento de falhas.
- [x] Equipamentos e referências recuperáveis em outra sessão, campos/filtros/comandos e histórico de lotação. Validado na E2.
- [x] Publicação e seleção do checklist compatível, preservando conteúdo e versão da execução. Validado na E3.

IDs principais na matriz — INT002, INT003, INT009, INT010, INT011, INT012, INT013, INT014, INT015, INT016, INT017, INT018, INT019, INT020, INT021, INT022, INT023, INT024, INT025, INT026, INT027, INT028, INT029, INT030, INT031, INT032, INT033, INT034, INT035, UI002, UI003, UI023, UI024, UI025, UI026.

### MVP02 — Programar o trabalho

Agenda e decisões centrais com testes API/E2E. Início e retomada pela programação já usam OS/revisão centrais. Conclusão web com PDF/atendimento integrada. Completar o planejamento residual. Esforço médio.

Dependências — Preparação mínima de MVP01.

- [ ] Reserva, reprogramação e cancelamento em sessões distintas, com pedidos/decisões, histórico e conflitos.
- [x] Abrir/retomar OS pela programação exata com identidade preservada no retry e atendimento após confirmação/PDF. Evidência em SchedulingIntegrationIT, concluir-inspecao.test.tsx e E2E com backend real.
- [ ] Planejamento/calendário/quadro usam os mesmos IDs, rotina e origem NC explícita.

IDs principais na matriz — INT036, INT037, INT038, INT039, INT040, INT041, INT042, INT043, UI006, UI031, UI032.

### MVP03 — Executar a inspeção

OS, revisões, respostas, evidências e formulário compartilhado aproveitáveis. Campo programado já inicia e retoma a revisão central em modo API. Classificação e finalização web estão integradas. Preparação com local/operador/observação e leituras declaradas, consulta de fotos e preservação em manifesto estão integradas. Aplicabilidade por modelo, correção formal de medidor e demais aceites residuais continuam pendentes. Esforço alto.

Dependências — MVP01 e MVP02 quando programada.

- [ ] Gestor/técnico abrem e retomam a OS com perguntas da revisão, progresso e pendências centrais.
- [ ] Respostas, identificação, medições e fotos persistem e voltam pela API, com conflitos preservando edição.
- [ ] Jornada de campo salva, sela, confirma e conclui com recuperação de falha parcial e reenvio.

IDs principais na matriz — INT044, INT045, INT046, INT047, INT048, INT049, INT050, INT051, INT052, INT053, INT054, INT055, INT056, INT057, INT058, UI027, UI029, UI033.

### MVP04 — Corrigir e liberar

Fluxo central concluído na E6: atribuição, comprovação, decisão independente, reinspeção vinculada e liberação separada. UI038 conserva somente avisos na E7. Ver e6-acceptance.md.

Dependências — MVP03.

- [x] Lista, detalhe, filtros e histórico de NC com responsável, prazo, ações e ciclo corrente.
- [x] Correção com evidência congelada na submissão e decisão por outra pessoa, incluindo nova tentativa.
- [x] Reinspeção e liberação/bloqueio com vínculo, motivo, versão e impedimento por NC alta/crítica.

IDs principais na matriz — INT059, INT060, INT061, INT062, INT063, INT064, INT065, INT066, INT067, INT068, UI030, UI038.

### MVP05 — Confirmar e documentar

PDF, retificação e atendimento preservado têm cobertura API/E2E. Confirmação, emissão e download integrados ao formulário. Completar retificação visual e documento de programação. Esforço médio.

Dependências — MVP03 e dados pertinentes de MVP04.

- [x] Confirmar, emitir, abrir e baixar PDF pelo frontend com estado real e retry. E2E verifica resposta perdida após emissão persistida, documento único e hash dos bytes baixados. Retificação visual e conteúdo empresarial completo continuam nas entregas seguintes.
- [x] Retificar com motivo/origem e consultar documentos anteriores preservando o PDF do atendimento. E2E real aprovado em 14/12/2026: retry, edição, nova confirmação, hashes e documento original do atendimento preservados.
- [ ] PDF de programação e conteúdo empresarial refletem seus fatos, com falhas e acesso tratados.

IDs principais na matriz — INT069, INT070, INT071, INT072, INT073, INT074, UI028, UI037.

## Marco B — continuidade em campo e avisos

### MVP06 — Acompanhar por avisos

Outbox/Kafka/inbox e avisos da agenda existentes. Caixa web e eventos restantes pendentes. Esforço médio/alto.

Dependências — Fatos MVP02–MVP05.

- [ ] Eventos de agenda/execução/NC com destinatários, origem, persistência atômica e deduplicação.
- [ ] Caixa web com filtros/paginação, contagem, leitura persistida e navegação autorizada.
- [ ] Preferências e resumo interno com efeito observável, retry e replay operacional.

IDs principais na matriz — INT075, INT076, INT077, INT078, INT079, INT080, INT081, UI035, UI036.

### MVP07 — Trabalhar sem conexão

Servidor de sync e recibos existentes. Cliente web durável pendente. Esforço alto.

Dependências — Contratos MVP01–MVP03 e MVP05.

- [ ] Preparar atribuições/referências e abrir sem rede com edição, arquivos e fila atômicos.
- [ ] Processar dependências com payload imutável, ACK durável, rejeição e resolução explícita de conflito.
- [ ] Reinício, ACK perdido, quota, atualização de cache e limpeza preservam conteúdo e resultado único.

IDs principais na matriz — INT005, INT091, INT092, INT093, INT094, INT095, INT096, INT097, INT098, INT099, UI007, UI034.

## Marco C — resultados e escopo completo

### MVP08 — Consultar resultados

Projeções centrais e fórmulas testadas. Completar painéis web, entrada de amostras e origem. Esforço alto.

Dependências — Fatos confiáveis MVP02–MVP05.

- [ ] Home, conclusões, panorama e histórico por IDs, período e frente históricos conciliados às listas.
- [ ] Radar com entrada/retificação de amostras, Pareto, séries e confiabilidade com filtros e origem.
- [ ] Gráficos e detalhes conciliados com conjunto conhecido, lacunas, denominador zero e retificação.

IDs principais na matriz — INT082, INT083, INT084, INT085, INT086, INT087, INT088, INT089, INT090, UI004, UI005, UI008, UI009, UI010, UI011, UI012, UI013, UI014, UI015, UI016, UI017, UI018, UI019, UI020, UI021, UI022.

### MVP09 — Homologar e operar

CI, runbook, inventário e E2E parcial existentes. Cobertura integral e restauração pendentes. Esforço transversal alto.

Dependências — Cada feature em validação.

- [ ] Contratos, regras, controles e fontes rastreáveis com cenários E2E versionados usando API real.
- [ ] Falhas, escopo, concorrência, retry, acessibilidade e regressão visual nas superfícies afetadas.
- [ ] Build/deploy, envs, observabilidade, migração e restauração reproduzíveis, com relatório AC01–AC17.

IDs principais na matriz — INT001, INT004, INT006, INT007, INT008, INT100, INT101, INT102, INT103, INT104, INT105, INT106, INT107, INT108, INT109, INT110, UI001, UI039, UI040.

## Regra de conclusão

Cada feature exige suas entregas e os aceites residuais da matriz funcionando pelo ponto de entrada normal com evidência pertinente. A matriz mantém o estado dos IDs detalhados e o detalhamento conserva o texto original. Checkboxes principais resumem resultados demonstrados. Integração online é validada no Marco A, offline/avisos no Marco B e escopo completo no Marco C. Offline e notificações permanecem no escopo aprovado.

Preparar a base mínima de MVP01 para executar MVP03 e completar cadastros conforme consumidores. Preparar UUIDs, versões e idempotência desde MVP02/MVP03. MVP09 valida cada fatia durante a implementação. Usar AGENTS da raiz/frontend para TDD e responsabilidades.
