# Entregas MVP — integração FLAPA

## 16/12/2026 — checkpoint de pausa solicitado durante a E5

E1–E4 aprovadas; E5 parcial; E6–E7 aguardam. Matriz preservada em 49 IDs concluídos e 101 abertos. Incrementos validados e commitados: `20fe78e` (gestor e motivo para leitura selada, V29) e `d5e6faf` (últimas leituras autorizadas na ficha). Evidências completas nas seções de progresso correspondentes: 60 Surefire + 81 integrações na correção; 9 integrações de preparação na projeção; 427 testes web e navegador real aprovados.

**Retomar na aplicabilidade de medidores por modelo.** O usuário confirmou não aplicável/opcional/obrigatório, legado não configurado e configuração preservada por revisão. A decisão está na spec. O teste `InspectionPreparationIT#snapshotsModelMeterPolicyAndRequiresApplicableReadings` reproduziu 404 em lugar de 200 em `target/e5-meter-policy-red.log`, antes da produção. Foram gravados os arquivos iniciais MeterConfiguration, ModelMeterPolicyRepository/Service, adaptadores HTTP/JDBC e V30__snapshot_model_meter_policy.sql. São WIP: não estão ligados à configuração Spring nem aos serviços de preparação/selagem/conteúdo. A V30 é nova e ainda não teve sua execução validada; V1–V29 não foram alteradas nesta fatia.

A interrupção ocorreu depois da gravação da V30 e antes das alterações de ligação e do comando de regressão; `target/e5-meter-policy-green.log` não existe. Nenhum teste verde da política foi observado. Antes de continuar, corrigir no novo teste a rota `/rectify` para `/rectifications`; revisar SQL, lock e contrato de leitura entre catálogo/revisão; ligar o bean e aplicar regras no núcleo Java, expor o snapshot em content e preservá-lo no manifesto. Depois implementar interface e completar testes de autorização, concorrência, SQL direto, replay, integração PostgreSQL e navegador. Atualizar contratos/DBML/ADR e rastreabilidade antes de encerrar E5; só então seguir E6 e E7. Não considerar esta política concluída nem iniciar pela E6.


Branch feature/005-full-mvp-integration. Reorganização autorizada em 13/12/2026 pela execução do [superprompt](../../docs/mvp-integration-superprompt.md). O acompanhamento principal usa nove features e três entregas por feature. Cada checkbox corresponde a um resultado pelo fluxo completo.

O [detalhamento original](tasks-detailed.md) preserva os aceites INT/UI. A [matriz](task-mapping.md) cobre os 150 IDs, com dependências, base existente e trabalho residual. Após o gate da E4, são **49 aceites concluídos e 101 abertos**. Consulte [plano](plan.md), [contratos](contracts.md), [cobertura](screen-coverage.md) e [progresso](progress.md).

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

**Gate aprovado em 16/12/2026.** A inspeção por QR oferece entrada manual em todos os navegadores e câmera onde suportada. INT026 permanece parcial até validar a decisão de liberação na E6. Ver [progress.md](progress.md).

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

Decisão 17/12: antecipar antes da E6 o offline necessário à UI027 (INT092–INT096), preservando execução, arquivos, fila e recibos. Implementar por fatias com provas duráveis; a E10 conserva seus demais aceites.

INT050/INT053/INT054 encerradas em 17/12: multipart PNG/JPEG e medidores com provas HTTP/PostgreSQL/UI/E2E. Estado atual: **52 IDs concluídos e 98 abertos**. Demais aceites da E5 continuam abertos; ver progress.md.

UI027: cabeçalho só anuncia salvo no estado confirmado. TDD, 431 testes web, build/lint e E2E real aprovados em 17/12; alternador offline ainda não encerrado. Ver progress.md.

Incremento 17/12: INT057 preserva edição e conflito quando a consulta de reconciliação falha. Vermelho, 430 testes web, build/lint e navegador com conflito PostgreSQL/rede offline aprovados; ver progress.md. Demais aceites seguem em revisão.

**Checkpoint de pausa em 17/12/2026.** Backend completo aprovado com 84 integrações. Política por modelo e painel validados; correção de entrada operacional por URL aprovada em teste selecionado. Reexecução confirmada nesta retomada: 429 testes web, build/lint e E2E real aprovados. O timeout não se repetiu. Prosseguir pela revisão dos aceites residuais da E5 antes de E6/E7. E5 permanece aberta. Detalhes em [progress.md](progress.md).

**Retomada em 17/12/2026.** A configuração de medidores da V30 já alimenta a preparação, a selagem e o conteúdo da revisão. O painel gestor por modelo foi ligado à API. Validar a jornada no navegador e a concorrência de gravação. Em seguida, revisar os aceites ainda abertos da execução antes da E6. Evidências em [progress.md](progress.md).

**Retomada em 16/12/2026.** O teste do checkpoint reproduziu 200 indevido em vez de 403. Decisão de gestor com motivo e autoria foi implementada na retificação, com V29 e validações HTTP/SQL. A interface envia e consulta o motivo. A projeção da última leitura foi integrada à ficha central, com origem, autorização histórica, integração PostgreSQL e navegador aprovados. E5 permanece aberta para aplicabilidade de medidores por modelo e demais aceites. A matriz conserva 49 IDs concluídos. Evidências em [progress.md](progress.md).

- [ ] Lista acima de 50, respostas em lote, arquivos, medidores, campo e reconciliação 409/falha parcial.

IDs absorvidos — INT002 (medições), INT044–INT050, INT053–INT055, INT057–INT058, UI027, UI029, UI033.

### E6 — Correção, reinspeção e liberação

- [ ] NC central, atribuição, ciclos congelados, decisão independente, reinspeção vinculada e política alta/crítica.

IDs absorvidos — INT002 (liberação/reinspeção), INT059–INT068, UI030, UI038 (liberação).

### E7 — Documentos e acesso às revisões

- [ ] Descoberta idempotente, laudo empresarial, PDF separado de programação e leitura/retificação por URL.

IDs absorvidos — INT069, INT071, INT073, UI028, UI037.

### E8 — Notificações e configurações

- [ ] Outbox/Kafka/inbox, caixa com paginação/leitura/origem e preferências de efeito real.

IDs absorvidos — INT075–INT081, UI035–UI036, UI038 (avisos).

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

INT013, INT016 e UI002 encerradas com testes e evidências. Base comum E1 validada. UI003 conserva os aceites transversais por consumidor. Base já validada em [progress.md](progress.md). Os 28 aceites concluídos permanecem preservados na [matriz](task-mapping.md).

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

Atribuição/submissão/verificação e consulta NC existentes. Faltam evidências, reinspeção e liberação. Esforço alto.

Dependências — MVP03.

- [ ] Lista, detalhe, filtros e histórico de NC com responsável, prazo, ações e ciclo corrente.
- [ ] Correção com evidência congelada na submissão e decisão por outra pessoa, incluindo nova tentativa.
- [ ] Reinspeção e liberação/bloqueio com vínculo, motivo, versão e impedimento por NC alta/crítica.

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
