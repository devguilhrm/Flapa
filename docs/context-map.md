# Contextos, contratos e propriedade de dados

Um executável e um PostgreSQL. Contexto delimita modelo, vocabulário e caminho de escrita; não implica microserviço ou banco separado. `catalog` deixou de ser módulo de negócio. As URLs `/api/v1/catalog/...` permanecem nos controllers de cada proprietário.

## Contextos e integrações

| Contexto | Responsabilidade | Contratos consumidos por outros módulos |
|---|---|---|
| Acesso (`access`) | Identidade ativa, associação e frente organizacional | `AccessPolicy`; administração/diretório atendem a borda de cadastro |
| Frota (`fleet`) | Equipamento/modelo/categoria/fabricante, frente corrente, lotação e baixa | `EquipmentAccess`: snapshot escalar e locks operacionais; não expõe Equipment |
| Checklists (`checklists`) | Definição publicada e suas regras, versões e fingerprint | `ChecklistDefinition`: elegibilidade por categoria e regras de uma versão |
| Execução (`serviceorders`) | Ordem, revisão, resposta, foto, pendência, selagem e concordância | `OrderOperationExecutor`, `DocumentSource`, `OrderScheduling`, `ScheduledOrders` |
| Tratamento (`nonconformities`) | Classificação, NC, ciclo, intervenção e decisão | `NonconformityRegistration` e `TreatmentCommands` |

Agenda, Documentos, Sincronização, Notificações e Indicadores são módulos de apoio com dados próprios. `platform` fornece transação, erro, relógio, manifesto e outbox; não concentra entidades de outros negócios. Inspeção é o fluxo de ordem/revisão, sem um agregado paralelo Inspection.

```mermaid
flowchart TD
  Execucao[serviceorders] --> Frota[fleet]
  Execucao --> Checklists[checklists]
  Execucao --> Tratamento[nonconformities]
  Checklists --> Frota
  Documentos[documents] --> Execucao
  Agenda[scheduling] --> Execucao
  Agenda --> Frota
  Sync[synchronization] --> Execucao
  Execucao --> Acesso[access]
  Frota --> Acesso
  Checklists --> Acesso
  Tratamento --> Acesso
```

O diagrama destaca chamadas de negócio. Os consumidores também usam os contratos técnicos de `platform`; consultas de notificações/indicadores aplicam `AccessPolicy`. Não existe dependência Java de Tratamento para Execução. A origem da NC é validada no contrato transacional e por integridade relacional.

## Escrita das 45 tabelas aplicadas (V25)

| Proprietário | Tabelas | Escritores |
|---|---|---|
| Acesso | usuario, frente_trabalho, usuario_frente, usuario_perfil_operacional | JdbcAccessAdministration e bootstrap opt-in do diretório MVP |
| Frota | fabricante, categoria_equipamento, modelo_equipamento | JdbcFleetCatalogCommands |
| Frota | equipamento, lotacao_equipamento, historico_equipamento | JdbcEquipmentRepository |
| Checklists | modelo_checklist, versao_checklist, grupo_checklist, item_checklist | JdbcChecklistRepository |
| Checklists | rascunho_modelo_checklist, versao_rascunho_checklist | JdbcChecklistDraftRepository; snapshots privados, imutáveis e versionados (V24) |
| Checklists | publicacao_checklist | JdbcChecklistRepository na transação da publicação; autoria/data preservadas (V25) |
| Execução | ordem_servico, auditoria | JdbcOrderRepository |
| Execução | revisao_ordem_servico, resposta_ordem_servico, evidencia_resposta, evidencia_removida | JdbcRevisionRepository; JdbcCompletionRepository sela a revisão |
| Execução | preparacao_revisao | JdbcPreparationRepository e trigger V23 (versão/auditoria do mesmo proprietário) |
| Execução | confirmacao_manifesto | JdbcCompletionRepository |
| Tratamento | componente, tipo_defeito | JdbcClassificationCatalog |
| Tratamento | nao_conformidade, nao_conformidade_revisao, historico_nao_conformidade | JdbcNonconformityRegistration abre/vincula; JdbcTreatmentRepository trata e registra histórico |
| Tratamento | ciclo_tratamento, acao_corretiva, validacao_correcao | JdbcTreatmentRepository |
| Agenda | agendamento_ordem_servico, historico_agendamento, pedido_cancelamento_agendamento, execucao_agendamento | JdbcScheduleRepository |
| Documentos | relatorio_ordem_servico | JdbcReportRepository |
| Sincronização | dispositivo, operacao_sincronizacao | JdbcSyncStore |
| Notificações | evento_processado, notificacao | JdbcNotificationInbox; JdbcNotificationQueries altera somente leitura |
| Indicadores | amostra_radar, causa_amostra_radar | JdbcRadarStore; dados mensais declarados e imutaveis |
| Transporte durável | evento_saida | JdbcEventOutbox faz append por contrato; NotificationPublisher altera somente publicado_em/tentativas |

O trigger V21 de evidencia_removida incrementa a versão da revisão e registra auditoria atomicamente, sob locks ordem → revisão. As três tabelas pertencem a Execução; o registro de retirada é imutável e não apaga bytes.

Operações complementares dentro de um proprietário não representam dois donos do mesmo agregado. A abertura/vínculo de NC usa NonconformityRegistration na transação de selagem. Produtores não escrevem diretamente o transporte Kafka. FKs e triggers cruzados preservam integridade no banco único; não autorizam comandos de outro módulo a escrever essas tabelas.

## Contratos operacionais e transações

- `EquipmentAccess.lockActive` bloqueia equipamento e retorna frente/categoria; abertura e reserva autorizam essa frente antes de persistir. `lock` preserva a ordem equipamento → reserva em transições da agenda. `current` permite a leitura consistente no contexto transacional do consumidor.
- `ChecklistDefinition.eligible` valida publicação/categoria antes da revisão inicial. `items` lê regras inclusive de versões arquivadas que continuam pertencendo a revisões antigas. A API não transporta enums ou entidades do domínio de Execução.
- `DocumentSource.source` retorna somente manifesto/hash preservados, frente histórica e presença de confirmação. ReportService revalida acesso e confirmação; PDFBox não acessa domínio de Execução.
- `OrderScheduling.requireExecuted` bloqueia a ordem e comprova equipamento, frente histórica, responsável, estado COMPLETED e revisão corrente selada/confirmada pelo executor. Quando a reserva fixa checklist, a versão deve coincidir. Retorna o ID da revisão elegível; `documents.api.RevisionReports` exige PDF já persistido dessa revisão. Agenda preserva o ID desse PDF no atendimento. O trigger V20 defende escrita SQL direta e impede substituir o atendimento histórico após retificação.
- `NonconformityRegistration.register` abre/vincula classificação de origem na transação de selagem. Falha desfaz revisão, NC, histórico e outbox. O contrato não inicia uma transação autônoma.
- Sync mantém transação externa do recibo e savepoint do comando. Após commit central, ACK pode ser recuperado pelo replay autorizado. Os tipos e hashes do protocolo v1 não mudaram.

Preparação de Execução bloqueia equipamento → ordem → revisão, inclusive no trigger V23. Consultas de sequência derivam equipamento pela OS e usam registros preservados, sem escrever em Frota. A projeção vigente herda a revisão de origem na retificação até receber conteúdo próprio.

Ordem de locks: dispositivo → recursos do comando; equipamento antes de reserva; ordem antes de revisão; NC antes de ciclo. Atendimento segue equipamento → reserva → ordem. Publicação bloqueia o modelo de checklist. Não há caminho inverso de escrita que adquira equipamento depois de bloquear ordem. Cadastro/transferência compartilham o lock de equipamento; concorrência é comprovada com conexões independentes.

## Leituras SQL transversais deliberadas

São contratos de leitura locais ao banco único, não caminhos de escrita. Não expandir automaticamente para novos campos/tabelas sem atualizar este inventário e seus testes.

| Leitor | Dados/finalidade | Limite e proteção |
|---|---|---|
| JdbcRevisionRepository.content | Item/grupo/versão e descrições do formulário da revisão | Versão fixada pela revisão; conteúdo publicado imutável; RevisionService autoriza ordem/frente antes da leitura |
| JdbcCompletionRepository | Snapshot de equipamento/modelo/frente e perguntas, identidade da classificação já vinculada | Somente materialização do manifesto ou comparação de replay sob lock da ordem/revisão; não altera Frota/Checklists/Tratamento |
| JdbcOrderRepository.history | NCs ligadas às revisões da ordem | OrderService autoriza frente histórica antes da projeção; não altera NC |
| JdbcOrderRepository.find/search | Nomes de equipamento/modelo/fabricante/categoria, frente histórica, autor/responsável e revisão corrente/progresso | Consulta paginada sem N+1; frente autorizada antes da exposição. `lock` bloqueia apenas a ordem (`FOR UPDATE OF o`); não escreve cadastros nem checklist. Progresso é respostas/itens da versão preservada, não permissão de concluir. |
| JdbcNonconformityRegistration | Resposta/revisão de origem e compatibilidade da retificação | Validar vínculo antes de escrever tabelas próprias; FKs/triggers e transação de selagem protegem a origem |
| JdbcTreatmentRepository | Frente/ordem/equipamento da resposta de origem, descrição do item e identificações cadastrais | Contexto histórico de autorização e leitura do tratamento sem N+1 na lista; ação/ciclo/histórico são dados próprios. Mutações continuam em Tratamento; não altera Execução/Frota/Checklists. |
| JdbcScheduleRepository | Nomes de equipamento/modelo/categoria, responsável, frente histórica e checklist selecionado | Projeção de reserva em uma consulta; escreve somente programação, pedido e histórico próprios, inclusive FK do PDF que fundamenta o atendimento. Exclusão por responsável protege concorrência no PostgreSQL. Elegibilidade, execução, disponibilidade de documento e origem NC são validadas pelos contratos Java dos proprietários. |
| JdbcNotificationInbox | Autor/responsáveis da ordem e usuários ativos na frente histórica | Contrato de seleção de destinatários dentro da inbox transacional; não escreve cadastro, ordem ou NC |
| JdbcNotificationQueries | Ordem e associação atual à frente | Destinatário autenticado e autorização na leitura/marcação; não altera associação/ordem |
| JdbcDashboardQuery | Fatos de ordens, revisões, NCs e agenda | Snapshot de leitura, filtros autorizados, frente histórica e fórmulas documentadas; sem escrita nem contagem multiplicada por anexos |

Esses contratos preservam joins e compatibilidade dos resultados existentes sem chamadas por registro. Acesso operacional à Frota, elegibilidade/regras de checklist e fonte documental já usam APIs Java dos proprietários. ArchUnit fiscaliza dependências Java; este inventário e a revisão das instruções DML comprovam a propriedade SQL.

## Autorização e bootstrap

As regras operacionais validam usuário ativo e frente além do escopo. Cadastro de classificações agora também revalida usuário ativo. Os endpoints administrativos de provisionamento de usuário/frente/associação preservam o contrato de bootstrap existente: JWT externo válido com catalog:write pode provisionar a identidade local inicial; não requerem identidade local prévia, evitando dependência circular. Essa exceção é restrita a AccessAdministration e não concede acesso aos fluxos operacionais.

Na reorganização original (ADR 002), não foram adicionados schema, migrations, dados artificiais ou dependências; as proteções V1–V11 foram preservadas. A Feature 005 evolui o schema por migrations novas, atualmente até V25, sem alterar as migrations aplicadas.

## Radar de metricas

Analytics e proprietario de amostra_radar e causa_amostra_radar (V12). JdbcRadarStore escreve apenas essas tabelas e le frota ao criar o snapshot, sob lock de equipamento adquirido pelo contrato EquipmentAccess. Frente/frota sao redundancia temporal deliberada, preservada por imutabilidade; nao reconciliar com cadastros atuais. Amostras mensais centrais declaradas por supervisor nao sao exemplos locais nem eventos de falha inferidos de NC. Contrato/formulas: ADR 003.

## E6 — leitura de ocorrências, reinspeção e decisão de uso

Frota é proprietária de liberacao_equipamento (V32) e de seu snapshot temporal, referenciado à auditoria do equipamento. `EquipmentReleaseDecisions` é consumido por Execução após autorizar a revisão de fundamento. Frota consulta `nonconformities.api.EquipmentImpediments`; não escreve NC. A decisão, versão/auditoria do equipamento e outbox compartilham a transação externa. Arquitetura Java permanece acíclica Execução → Frota → Tratamento. Locks da decisão: equipamento → ordem → revisão; a selagem também serializa no equipamento antes de criar um impedimento.

`JdbcReleaseRepository` lê somente identidade/estado/ocorrência da revisão/ordem para avaliar vigência do fundamento, sem alterar Execução. `JdbcTreatmentRepository` acrescenta leitura de respostas/revisões/ordens concluídas e confirmações para qualificar reinspeção e expor prova histórica; escreve exclusivamente o vínculo reinspecao_nc (V33) e versão/histórico/outbox de Tratamento, sob lock da NC. Frentes de origem/destino são revalidadas e vínculos históricos inacessíveis são omitidos do detalhe. Respostas seladas permanecem imutáveis.

`JdbcOccurrenceRepository` é projeção de Execução sobre respostas/revisões, referências cadastrais e pares de nao_conformidade_revisao/NC. Não escreve Tratamento. Frente histórica e proprietário precedem filtro/contagem/paginação, em snapshot REPEATABLE_READ. Uma resposta NC ainda sem vínculo é exposta sem fabricar estado/criticidade de NC. A associação por revisão e a entidade NC têm identidades e populações diferentes.

## Notificações e preferências na E7

Notificações escreve preferencia_notificacao (V34) e evento_processado/notificacao; não altera as origens. Lê frente de OS/programação e compatibilidade de revisão/NC para validar envelopes. Para EQUIPMENT_RELEASED/BLOCKED, lê liberacao_equipamento por equipamento/versão/revisão/tipo, preservando a frente da decisão mesmo após transferência; essa leitura não concede escrita em Frota. Consultas de resumo contam OS/NC centrais autorizadas sem multiplicação por respostas/anexos. Matriz de audiência, identidade e legado em specs/005-mvp-full-integration/e7-events.md.

DocumentSource.Snapshot inclui orderId, revisionId, frente histórica e proprietário autorizado para Documentos emitir REPORT_AVAILABLE na mesma transação do PDF. A inserção concorrente por revisão/template recupera o vencedor; somente o emissor do documento novo acrescenta o evento. Documento anterior, hash e manifesto são preservados.

OrderOperationExecutor.origin fornece a Sincronização uma projeção autorizada de OS/revisão/frente para avisar conflito sem ler/escrever tabelas privadas de Execução. Recibo e evento pertencem à mesma transação externa; negócio rejeitado é desfeito no savepoint. O UUID do agregado do aviso deriva da identidade composta dispositivo/operação; não altera o UUID do protocolo nem seu fingerprint.
