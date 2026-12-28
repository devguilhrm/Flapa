# Feature 005 — Integração funcional completa do MVP web

Estado: implementação em andamento; aceites ainda não homologados integralmente. Criada em 11/12/2026 na branch `feature/005-full-mvp-integration`, derivada de `feature-003`. Continuação da refatoração em [frontend-refactoring](../frontend-refactoring/final-report.md), sem reabrir suas tarefas concluídas.

## Entregas por marcos

MVP03/MVP05 — conclusão pela tela. Após salvar as respostas, o usuário revisa o conteúdo, classifica cada NC com componente/tipo/criticidade e descrição e confirma a intenção. A interface coordena selagem, confirmação do hash recebido, conclusão da OS, emissão do PDF e atendimento da programação quando vinculada. Sucesso só é apresentado após concluir essas etapas. Falha conserva o comando de selagem e seus UUIDs para reenvio. Retomar após falha de PDF não repete a conclusão já persistida. Revisão selada consultada após recarga permite retomar confirmação/documento sem reabrir respostas.

A execução usa nove features em [tasks.md](tasks.md), com dependências e diagnóstico em [plan.md](plan.md). O Marco A valida a operação online, o Marco B valida offline/avisos e o Marco C encerra análises e homologação do escopo completo. Cada marco informa capacidades efetivamente demonstradas. A [matriz](task-mapping.md) conserva os 150 IDs e aceites do [detalhamento original](tasks-detailed.md). A reorganização preserva as decisões aceitas e o trabalho residual.

MVP02/MVP03 — início pela programação. `POST /api/v1/schedule/{id}/start` recebe `expectedVersion/checklistVersionId`. O responsável selecionado inicia a própria tarefa, incluindo gestor quando responsável. O servidor abre OS e revisão e inicia a OS na mesma transação do vínculo/histórico/outbox. Checklist fixado na agenda é obrigatório, e a escolha para reserva sem versão deve ser publicada e compatível. A programação continua RESERVED até atendimento por documento e sua versão é incrementada ao iniciar. Reenvio recupera os IDs da execução, e outra reserva recebe outra OS. `GET /{id}/execution` retorna o vínculo ou 204 quando ainda não iniciou. A V22 preserva esse vínculo e recusa alteração dos dados da reserva ou cancelamento isolado após o início. O cancelamento da OS é tratado por seu comando próprio. A jornada web carrega o formulário central com os IDs recebidos, inclusive após recarga. Medições, preparação completa e finalização de campo seguem nos aceites residuais de MVP03.

## Objetivo e decisão de escopo

O atendimento de uma reserva exige OS concluída no equipamento e na frente da programação, revisão corrente confirmada e PDF preservado dessa revisão. Falta de PDF retorna 409 com código `SCHEDULE_REPORT_REQUIRED`. O resultado guarda o documento que comprovou o atendimento. Repetir o mesmo comando conserva a versão da reserva e o vínculo original, inclusive depois de uma retificação.

A reserva e a decisão de cancelamento geram avisos internos para o técnico. O pedido gera um aviso para os gestores da frente. Os destinatários, o motivo e a programação ficam vinculados ao evento persistido na transação do comando. A entrega repetida à caixa interna conserva um único aviso por evento e destinatário. Lista e marcação de leitura revalidam o acesso à frente.

Em 12/12/2026 o usuário aceitou o pacote de propostas das seções 4, 5 e 7–12 de `docs/mvp-consolidation/product-scope-adaptations.md`: publicação corporativa por categoria, agenda sem sobreposição de equipamento/técnico, transferência imediata sem reescrita histórica, liberação explícita impedida por NC alta/crítica, correção verificada em ciclo, PDF para atendimento, retificação mensal e notificações internas. Essa decisão substitui o estado “proposto” desses pontos; configurações externas não fornecidas continuam pendentes.

Em 13/12/2026 o usuário confirmou que gestor também executa inspeções e verifica correções no sistema. Isso permite iniciar/concluir a própria execução sem retirar a independência do verificador da correção. Para equipamento, consultar a consolidação das respostas já existente; não substituir série física nem inventar obrigatoriedades adicionais por omissão. Técnico consulta somente inspeções próprias/atribuídas, inclusive conteúdo, fotos e PDF; gestor consulta a frente autorizada. O filtro de propriedade precede paginação e contagem. Essa política é aplicada ao perfil declaratório MVP; o perfil autenticado conserva os escopos e a compatibilidade anterior.

INT003/INT045: POST service-orders/{id}/start com expectedVersion registra responsável e início central e retorna IN_PROGRESS. Replay pelo mesmo responsável/versão recupera o fato único; versão desatualizada ou ator diferente conflita. POST /complete exige revisão selada e confirmada, responsável corrente e versão; sem confirmação retorna REVISION_NOT_CONFIRMED. Conclusão registra COMPLETED/instante central, sem aprovação genérica do gestor. Cancelamento iniciado usa comando separado e preserva início; ordem concluída não é cancelável. Retificação conserva os fatos da conclusão original.

INT037–INT041: agenda recusa sobreposição [startsAt,endsAt) do equipamento ou responsável; intervalos contíguos são permitidos. POST schedule/{id}/reschedule recebe expectedVersion/responsibleId/startsAt/endsAt/reason, preserva UUID e audita nova versão. Replay idêntico recupera resultado, conteúdo diferente na mesma versão conflita. POST /cancellation-requests recebe id/expectedVersion/reason pelo responsável: cria solicitação PENDING e incrementa versão, mantendo RESERVED. POST /cancellation-requests/{requestId}/decision recebe expectedVersion/approved/reason por gestor: APPROVED cancela; REJECTED mantém reserva; ambos auditam. Técnico não cancela diretamente. GET /history informa ator/instante/versão/motivo; consulta pessoal filtra responsável por UUID. No perfil autenticado permanecem os escopos anteriores; papéis declaratórios do MVP conduzem regras operacionais sem prova de identidade.

Ao reprogramar, o gestor informa o motivo. O campo opcional `execution` contém equipamento, versão de checklist e operador. Quando omitido, esses campos mantêm seus valores. A versão de checklist pode ser nula em uma programação legada. A troca deve respeitar a frente da programação e a origem da NC. O histórico registra os valores vigentes em cada nova versão. O comando de desfazer reenvia os valores anteriores usando a versão recebida na alteração.

Reversão de cancelamento: POST schedule/{id}/restore recebe expectedVersion/reason, exige gestor, estado CANCELLED e equipamento ativo na frente preservada. Retorna RESERVED com nova versão e histórico RESTORED. Reenvio idêntico recupera a reversão; sobreposição atual de equipamento ou responsável impede a operação inteira. Na interface, cancelamento e reversão só mudam o registro após resposta central; conflito preserva registro e motivo, e gesto de cancelamento não dispensa a linha antes da confirmação.

Entregar os fluxos do gestor e do técnico usando React → API Spring Boot → PostgreSQL, com dados recuperáveis em outro navegador, evidências, documentos, agenda, NC, notificações e métricas coerentes. Persistência local deixa de ser fonte oficial de fatos operacionais. Exemplos ficam em modo demonstração explícito, isolados da operação.

Por instrução expressa do usuário, esta feature não exige autenticação no backend: sem login remoto, JWT, emissor OIDC ou senha para chamar a API no ambiente MVP. Identificação operacional continua necessária para autoria, agenda, destinatários e revisão independente. O mecanismo temporário é definido no [ADR 005](../../docs/adr/005-mvp-without-authentication.md). Ele não comprova identidade nem isolamento de segurança. O controle visual de perfil serve à navegação; não é autorização confiável.

“Sem erros” significa cumprir os aceites e tratar falhas observáveis, sem perda silenciosa de conteúdo, duplicação de comandos ou sucesso fictício. Não constitui promessa de ausência absoluta de defeitos.

## Escopo obrigatório

- Seleção de ator operacional gestor/técnico e frente; catálogo central de usuários ativos e frentes.
- Cadastro e referências de equipamento, edição, transferência, baixa, reativação e consulta histórica; identificadores apresentados pela interface persistidos no servidor.
- Catálogo real de checklist por categoria/equipamento, publicação versionada, preservação das versões anteriores e rascunho de preenchimento.
- Agenda com equipamento, técnico, início e fim; criação, consulta, reprogramação, pedido/decisão de cancelamento e vínculo de atendimento por ID.
- Inspeção criada pelo gestor ou técnico; início explícito; preenchimento com respostas, observações, imagens e medições; retomada; conclusão válida pelo técnico.
- Estados observáveis em aberto, em andamento, concluída e cancelada. Não introduzir aprovação genérica do gestor para concluir inspeção. Revisão e confirmação documental continuam conceitos próprios.
- NC de selagem, classificações, listagem, detalhe, atribuição, correção, submissão e verificação do ciclo corrente por outro ator; reinspeção vinculada sem resolver NC por semelhança de nomes.
- Registro explícito de liberação/bloqueio e seu histórico, separado da conclusão da inspeção e da resolução da NC.
- PDF empresarial de revisão confirmada, download, emissão repetida idempotente e retificação com preservação do anterior; documento de agenda quando solicitado pela tela.
- Home, histórico, conclusões, panorama e radar com fonte central, filtros e origem consultável. Radar segue ADR 003: totais mensais declarados, não inferência de reparo a partir do tempo de NC.
- Caixa interna de notificações e leitura persistida; conclusão com NC recebe destaque e destinatário gestor. Outbox/Kafka/inbox devem funcionar com retry e replay.
- Offline web funcional para execução: preparação, rascunhos/imagens duráveis, fila, ACK e conflitos; não apenas cache de tela. APK nativo é posterior, sem ser necessário para homologar o web.
- Preferências visuais locais; preferências que realmente alterem processamento central têm contrato persistido. Não oferecer e-mail ou resumo que o sistema não entrega.
- Ambiente reproduzível, migrações, backup/restauração ensaiados e verificação ponta a ponta com API real.

## Fora desta feature

OIDC/JWT produtivo, prova de identidade, certificado digital, APK nativo, push externo/e-mail sem provedor, telemetria automática, microsserviços e editor avançado de checklist. Essas exclusões não permitem declarar tais capacidades prontas. O backend autenticado existente deve continuar disponível em seu perfil separado.

## Regras do contrato

Atendimento da programação (INT041/INT074): `POST schedule/{id}/fulfill` recebe
`expectedVersion/orderId`. Exige responsável compatível, mesma máquina/frente,
inspeção `COMPLETED`, revisão corrente selada e confirmada pelo executor e PDF
persistido dessa revisão. Se a reserva fixou checklist, a revisão deve usá-lo.
Sem PDF retorna `409 SCHEDULE_REPORT_REQUIRED`, sem alterar reserva, histórico ou
outbox. O atendimento preserva `context.reportId`; uma retificação futura não
troca o documento que fundamentou o atendimento. Reenvio do mesmo comando
recupera a versão atendida; outra OS ou versão conflita. Uma OS não atende duas
reservas, mesmo no mesmo dia. Técnico só atende programação própria; gestor pode
registrar atendimento da execução do responsável. Histórico e evento de
atendimento são gravados na mesma transação. Não se infere atendimento por data.

Indicadores operacionais (INT083/UI004): fórmula `flapa-v2` usa conclusão explícita
da OS (`COMPLETED`, `completedAt`) para população e produtividade; somente
`IN_PROGRESS` entra em execução. Selagem sozinha não conclui inspeção. Retificação
preserva a data da conclusão e a identidade da OS; a última revisão selada fornece
as respostas. Atendimento conta o fato `FULFILLED` preservado, sem exigir o estado
antigo OPEN da OS. Consulta analítica exige gestor no perfil MVP; o perfil JWT
conserva a política de escopos existente. NCs conservam população e prazo próprios.

1. API canônica em `/api/v1`, nomes JSON do Spring em inglês/camelCase. Adaptadores convertem para o domínio português do frontend; não criar uma segunda API legada em português.
2. IDs UUID estáveis: usuário, frente, equipamento, programação, ordem, revisão, item, evidência, NC, ciclo, documento e operação. Nunca correlacionar por nome, frota formatada ou data aproximada.
3. Horário central em UTC, apresentação e interpretação de dias em `America/Recife`. Janela temporal [início,fim), fim exclusivo. Meses do radar usam YYYY-MM. Horas em duas casas e quilômetros inteiros na apresentação; precisão de persistência explicitada por tipo de medição.
4. Concorrência por `expectedVersion`; usar versão retornada após cada gravação, inclusive upload. Um conflito preserva o conteúdo local e pede reconciliação; não repetir automaticamente com a versão nova.
5. Comando repetido com mesma identidade e conteúdo recupera resultado; outra carga para a mesma identidade conflita. Se resposta se perder após commit, reconciliar antes de criar outra identidade.
6. Erros seguem `ApiError`, inclusive falha de validação por campo. Cliente trata HTTP não JSON, indisponibilidade, cancelamento, timeout e corpo vazio. Não há fallback automático para exemplos.
7. Listas não podem truncar silenciosamente nos primeiros 50 registros. Ordens já usam array mais `X-Total-Count`, `X-Limit`, `X-Offset`, `X-Has-Next`; cliente precisa ler cabeçalhos. Outros contratos devem informar explicitamente como continuar a consulta.
8. Imagens PNG/JPEG, até os limites centrais atuais de 10 MB e 25 MP. Upload envia `id`, `expectedVersion`, `file`, direcionado a item da revisão; arquivo e versão ficam reconciliáveis após falha parcial.
9. Dados publicados/selados e documentos anteriores são preservados. Retificação é nova identidade/revisão com motivo; exclusão local não pode destruir prova histórica.
10. RB01 e RB10 têm exceção temporária de autenticação apenas no perfil MVP. Regras de existência/atividade do ator, referências, frente histórica, integridade e segregação executor/verificador permanecem. A escolha de ator é declaratória.

## Aceites observáveis

Remoção de evidência (INT052): POST
`service-orders/revisions/{revisionId}/evidence/{evidenceId}/remove` recebe
`expectedVersion/reason`. Somente rascunho editável e alvo da mesma revisão;
autoria/frente são revalidadas. A operação incrementa a versão e registra ator,
motivo e horário central. Os bytes permanecem preservados: a evidência deixa de compor o
conteúdo ativo, pendências, manifesto e cópias por retificação. Download operacional
retorna 404 para a evidência retirada. Reenvio da mesma versão-base/ator/motivo
recupera o resultado sem novo evento; outro corpo conflita. Reenvio do upload com
ID retirado não ressuscita conteúdo. A revisão selada conserva os seus arquivos;
alteração posterior exige retificação, que recebe novos IDs de evidência.

O recibo da retirada é `{revisionId,version}`, com a versão produzida pelo comando,
inclusive quando a revisão foi alterada/selada depois. O cliente não usa replay para
adotar silenciosamente uma versão posterior. Só retira a foto da tela após ACK;
perda de resposta permite reenviar o mesmo alvo/versão-base/motivo. Respostas locais
pendentes são gravadas antes da retirada; uma falha de transporte, sozinha, não
constitui nova edição das respostas. Conflito preserva conteúdo e motivo.

| ID | Cenário de aceite |
| --- | --- |
| AC01 | Ambiente vazio sobe com migrations, bootstrap mínimo explícito e API acessível sem Bearer no perfil MVP; ator desconhecido produz erro de contrato, nunca NullPointerException. |
| AC02 | Gestor cadastra equipamento com identificadores, outro navegador recupera detalhe e filtros; duplicidade de placa/série é recusada; transferência preserva a frente das inspeções antigas. |
| AC03 | Checklist publicado real aparece para equipamento elegível; publicar nova versão não altera execução iniciada; categoria incompatível é rejeitada. |
| AC04 | Reserva atribuída aparece na agenda do técnico por UUID. Reprogramação preserva identidade e detecta conflito concorrente. Pedido do técnico aguarda decisão; somente decisão cancela. |
| AC05 | Técnico inicia uma inspeção; gestor observa em andamento e início central. Sair e voltar recupera respostas, fotos e medições; outra sessão vê o conteúdo recebido centralmente. |
| AC06 | Lote inválido faz rollback. Duas abas com a mesma versão não sobrescrevem edição; interface preserva a edição conflitante e oferece recuperação. |
| AC07 | Imagem aparece após recarga e download tem os bytes aceitos. Falha depois do salvamento de respostas e antes/depois do upload pode ser retomada sem duplicar evidência. |
| AC08 | Conclusão com pendência é bloqueada. Conclusão válida gera uma inspeção concluída, confirma a revisão e cria cada NC uma vez; reenvio recupera resultado. Não há espera genérica de aprovação do gestor. |
| AC09 | Outro gestor abre NC depois e recupera ciclo atual; executor não aprova a própria correção; ciclo antigo é rejeitado; reprovação conserva história e permite novo ciclo. |
| AC10 | Liberação/bloqueio registra decisão, ator e horário; NC alta/crítica participa da política explícita de impedimento. Resolver NC não registra liberação fictícia. |
| AC11 | PDF real contém dados da revisão, inspetor, medições e evidências/referências; hash/identidade preservados; retificação conserva o PDF anterior. |
| AC12 | Gestor recebe conclusão e destaque de NC pela caixa interna. Kafka indisponível mantém outbox; recuperação e replay não duplicam notificação; leitura permanece após recarga. |
| AC13 | Home e radar não incluem fixtures. Totais e gráficos reconciliam com fontes; falhas/horas declaradas geram MTBF, MTTR, disponibilidade e R(t) do ADR 003; zero denominador exibe indisponível. |
| AC14 | Sem conexão, execução previamente preparada e imagens sobrevivem ao reinício do navegador. Ao reconectar, perda de ACK não duplica fatos. Conflito mantém conteúdo e exige escolha explícita. |
| AC15 | Filtros, busca, ordenação e paginação operam no conjunto central, inclusive >50 registros; trocar filtros durante consulta não mostra resultado obsoleto. |
| AC16 | Todas as ações visíveis têm efeito confirmado ou mensagem acionável. APIs paradas e 400/404/409/413/415/500 não geram sucesso fictício nem erro JavaScript sem tratamento. |
| AC17 | Restaurar backup em banco separado recupera inspeção, imagem e PDF; teste E2E com API/PostgreSQL/Kafka reais cobre gestor e técnico em sessões distintas. |

## Referências e estado da entrega

[Auditoria](audit.md), [matriz de contratos](contracts.md), [plano](plan.md), [tarefas](tasks.md). O estado de execução é registrado em tasks.md e progress.md. A especificação não comprova, por si só, nenhum aceite. A homologação integral permanece pendente.

## Regressões de integração executadas nesta continuação

INT048/INT050: salvar respostas usa POST `service-orders/revisions/{id}/answers`, corpo `{expectedVersion,responses}` e condições CONFORMING/NONCONFORMING/NOT_APPLICABLE. Lote vazio não gera escrita. Conflito é preservado sem retry com versão nova. Upload usa alvo item e multipart `id/expectedVersion/file`, encadeando a versão retornada pelo salvamento. O retorno é RevisionDetails, e não o DTO legado de arquivo.

INT034/INT049/UI028: retomar revisão consulta histórico da OS e escolhe o maior número de revisão, independentemente da ordem da lista. Perguntas e regras vêm de `/content` da revisão, preservando acesso a conteúdo arquivado; não consultar elegibilidade atual do equipamento para reconstruir formulário histórico. Ausência de revisão retorna erro acionável. Essas regressões não encerram os demais aceites das tarefas, como reconciliação durável de ACK, preview e execução de campo.

INT016 — transporte de listas e arquivos: HTML/XHTML identificado pelo Content-Type em download não deve ser entregue como arquivo. JSON inválido, corpo que não seja array e metadados ausentes/inválidos em consulta paginada retornam ErroApi com code INVALID_RESPONSE, preservando o status HTTP. Não fabricar lista/total nem repetir escrita. Downloads PDF válidos, cancelamento, erros centrais e timeout conservam seus contratos.

## Incremento MVP03 — preparação e leituras declaradas

O rascunho preserva local, operador e observação geral por comando UUID e versão-base. Campos vazios são permitidos para não inventar obrigatoriedade ainda não configurada; limites: local/operador 200 caracteres e observação 4000. Horímetro e hodômetro são leituras declaradas opcionais de medidores efetivamente presentes, sem deduzir aplicabilidade pelo nome da categoria. Horas admitem duas casas e quilômetros inteiros, não negativos, dentro da capacidade NUMERIC(18,2)/NUMERIC(18,0). Com leitura, observedAt é obrigatório, em UTC no contrato e interpretado em America/Recife na tela.

POST service-orders/revisions/{id}/preparation recebe id/expectedVersion/location/operator/notes/hourMeter/odometer/observedAt. Cada comando é imutável; mesma identidade/ator/payload recupera o recibo original, outro conteúdo conflita. A revisão é incrementada e a auditoria acompanha a transação. Conteúdo selado não muda. Retificação herda a preparação de origem até registrar correção própria; o manifesto/PDF anterior permanece preservado. Não há backfill de leituras históricas.

O cancelamento posterior da OS não invalida o recibo de preparação já confirmado. Replay revalida acesso e identidade/conteúdo e recupera a versão originalmente produzida. Um comando novo continua recusado na OS cancelada; leituras preservadas continuam compondo a sequência do equipamento. O lock do equipamento serializa recuperação e gravação antes da validação de edição para comandos novos.

Comparação usa observedAt, nunca chegada da rede: leitura intermediária respeita predecessora e sucessora do mesmo equipamento/medidor; valores iguais são permitidos. No mesmo instante declarado, o registro central mais recente desempata, sem permitir regressão; horários diferentes continuam ordenados pelo evento, mesmo com chegada invertida. Alterar a preparação cria novo comando preservando o anterior; eventos da própria revisão também participam da validação de regressão. Retificação conserva a origem e admite conteúdo próprio sem reescrever a revisão anterior. Troca/reset de medidor não é entregue neste incremento. A política configurável de aplicabilidade por modelo permanece no aceite residual INT053.

**Aplicabilidade confirmada em 16/12/2026.** O gestor configura cada medidor por modelo como não aplicável, opcional ou obrigatório. O legado permanece não configurado. Cada nova revisão fixa a configuração recebida, preservando seu conteúdo quando o cadastro evolui. Retificação conserva a configuração da origem. O medidor obrigatório precisa estar preenchido antes da selagem. Medidor não aplicável não recebe leitura. A ausência de configuração preserva o tratamento atual de campos opcionais, com indicação explícita na consulta. A implementação desta política segue na E5.

**Decisão para E5 em 16/12/2026.** O executor pode corrigir os valores de um rascunho. Depois da selagem, a correção de medidor exige decisão de um gestor e preserva a leitura de origem e o conteúdo confirmado. A decisão deve ficar auditável com motivo, ator e instante central. Na edição em rascunho, uma recusa de validação permite corrigir os campos e cria outro UUID de comando na mesma versão. Falha de transporte conserva o UUID e o conteúdo do envio que pode ter sido recebido. Essa regra se aplica à correção de medidor, sem acrescentar aprovação genérica da inspeção.

Consulta de foto (INT051): pelo formulário central em rascunho ou selado, a ação de visualizar recupera os bytes com X-Actor-Id e valida MIME/assinatura PNG/JPEG antes de gerar URL de Blob. A foto pode ser aberta ou salva; erro não fabrica link e permite retry. Desmontar/remover a região aborta consulta e revoga URL; resposta tardia não recria a referência. Após recarga, a consulta usa novamente o ID central. O modo demonstrativo não oferece download de bytes operacionais.

## Incremento MVP05 — retificação visual e revisão histórica

Na última revisão selada, o formulário central oferece retificação com motivo obrigatório. Envia UUID estável e origem; campos ficam congelados após iniciar envio. Resposta perdida permite reenviar o mesmo comando. Conflito preserva motivo/origem e oferece recarga explícita. Sucesso recarrega a mesma OS na nova revisão DRAFT, sem reabrir ou alterar a anterior. O estado de confirmação/documento anterior não substitui a conclusão da nova revisão.

Histórico permite selecionar revisão por ID na URL e consultar/emitir seu PDF confirmado pelo contrato existente, com ator e bytes preservados. Seleção só aceita IDs do histórico autorizado da OS. Revisão histórica permanece somente leitura e carrega perguntas da versão preservada. NCs já vinculadas à origem mantêm suas identidades/classificações quando a resposta continuar NC; retificar texto não cria automaticamente outra NC. Resolver NC continua sendo fluxo próprio.

## Incremento MVP01 — catálogo corporativo e publicação web

Técnico e gestor ativos consultam o catálogo corporativo em GET catalog/checklists, com categoryId/q e paginação em headers. A lista inclui somente versões publicadas, com modelId/categoryId/categoryName/number/name/status; arquivadas continuam recuperáveis por GET catalog/checklists/{versionId}, incluindo grupos/perguntas/regras preservados. Consulta corporativa não concede acesso às execuções de outro usuário. Publicar uma nova versão não altera a execução existente. Categoria incompatível continua recusada na criação da revisão.

A publicação web mantém o comando UUID e seu conteúdo após iniciar envio, permitindo reenviar o mesmo corpo após resposta perdida. Erro não descarta o formulário nem produz aviso de sucesso. Nova edição de versão preserva modelo/nome/categoria e cria novos IDs de versão/grupos/itens. Rascunho de definição é distinto de respostas de inspeção. Todos os controles de publicação devem permanecer acessíveis a técnico e gestor pelo menu Checklist.

Rascunhos de definição são privados do autor e recuperáveis pelo servidor em outra sessão. POST catalog/checklist-drafts/{id} recebe expectedVersion (zero para criar) e definition com a árvore incompleta; salva snapshot imutável e retorna id/version/definition/updatedAt. Replay do mesmo conteúdo/base recupera a versão produzida, mesmo após edições posteriores; mesma base com outro conteúdo conflita. GET da lista/detalhe limita ao autor ativo. Um rascunho cuja versionId já foi publicada deixa de admitir novas edições; nova versão começa com outro UUID. O payload JSONB representa a árvore ainda incompleta de edição, não substitui as tabelas normalizadas de publicação. Não há backfill nem importação automática de modelos demonstrativos.

## Continuação de 14/12/2026 — concorrência de cadastro

INT022/AC06: a versão-base pertence ao rascunho aberto. Atualizar a lista ou receber conflito não permite adotar outra versão implicitamente. Em 409 VERSION_CONFLICT, a tela conserva os campos e consulta o cadastro central para comparação. A pessoa escolhe manter seus campos usando a versão central como nova base, ou substituí-los pelo cadastro central. A escolha não grava: novo salvamento revalida a concorrência no servidor.

E1 — contexto operacional no shell: depois de selecionar usuário e frente do diretório, o cabeçalho mostra nome, perfil e frente ativos. A saudação da Visão geral usa o mesmo nome. Após sair e selecionar outro contexto, a rota protegida renderiza somente a identidade nova. A frente exibida identifica a seleção da sessão; os filtros de dados de cada tela seguem seus contratos próprios.

E1 — rascunhos locais têm namespace por ator e frente. Troca de contexto conserva os bytes e respostas anteriores e apresenta somente o conteúdo do contexto selecionado. Dados legados sem autoria permanecem preservados no namespace legado, sem adoção implícita por um ator operacional. Retornar ao contexto original recupera seu rascunho.

E1 — mensagens de erro HTTP exibem o detalhe central e as mensagens por campo. O objeto ErroApi preserva code, status e fields para apresentação específica. A identificação de ator/frente permanece visível em 390 px e a barra pode ocupar mais de uma linha.

E2 — transferência exige motivo informado pelo gestor. POST catalog/equipment/{id}/transfer recebe expectedVersion, workFrontId e reason. O histórico preserva o motivo na mesma transação da lotação. Replay com mesmo destino/base/motivo recupera resultado único; motivo diferente na mesma base conflita. Ausência de motivo falha sem alterar versão ou lotação. O formulário conserva destino/motivo enquanto aguarda ACK ou após falha.

## Decisão de cadastro — 15/12/2026 (E2)

O usuário confirmou placa, patrimônio, série, ano e código interno opcionais; patrimônio sem unicidade; série globalmente única conforme V14; código interno livre, separado da série física. A transferência não recalcula identificadores. Campos desconhecidos do legado permanecem ausentes. Essa decisão resolve os pontos de cadastro anteriormente pendentes, sem alterar checksums de migrations aplicadas.

INT024/UI025: o detalhe do equipamento consulta GET catalog/equipment/{id}/allocations e /history. Exibe os intervalos autorizados, IDs de frente/ator, ação, motivo, versão e instante; não reconstrói o passado pelo estado atual. Falha tem retry explícito; troca de equipamento descarta a resposta anterior.

## Administração mínima — E2 / INT028

POST catalog/work-fronts exige gestor ativo e grava frente e vínculo do criador na mesma transação. Reenvio com UUID/código/nome iguais recupera o cadastro autorizado; conteúdo divergente conflita. Um gestor sem acesso não adquire uma frente existente por replay. POST catalog/users aceita id/subject/name/role/workFrontId (role ausente conserva técnico; frente opcional preserva contrato anterior). Quando informada, a frente é autorizada antes da escrita; usuário/perfil/vínculo são persistidos juntos. POST catalog/users/{userId}/work-fronts/{frontId} exige gestor e acesso à frente. Perfil MVP permanece declaratório, sem senha fictícia ou prova de identidade.

O painel em /equipamentos cadastra frentes, pessoas com perfil e vínculo e associa usuário existente por UUID. Conserva o comando após início do envio, oferecendo retry com mesma identidade/carga em falha de transporte. Rejeição de validação admite correção explícita. Após ACK atualiza as referências sem desmontar a confirmação. Não são criadas rotas paralelas nem credenciais.
## Consulta central da frota — E2 / INT023 / UI024

Busca e filtros cadastrais devem usar o GET paginado existente da frota: identificação, situação e referências UUID no escopo da frente selecionada. A lista percorre todas as páginas filtradas; cartões contam o conjunto filtrado completo, inclusive baixados. Opções permanecem recuperáveis ao limpar o recorte. Período de eventos se aplica ao calendário histórico, sem simular data cadastral desconhecida. Falha da consulta mostra erro/retry e não apresenta um filtro local como resultado central. Respostas atrasadas são descartadas. Aceite inclui mais de 100 registros e busca por equipamento da última página.

## Conteúdo executável do checklist — E3

A publicação aceita instrução opcional de até 4000 caracteres por item. Ausência ou texto em branco representa falta de instrução. A instrução acompanha a pergunta na versão publicada, no catálogo por equipamento e no conteúdo da revisão, na ordem publicada de grupos e itens. Publicar uma versão seguinte preserva as instruções anteriores. Reenviar a mesma versão com instrução diferente retorna conflito; versões emitidas sem instrução conservam sua identidade de publicação.

Quando o item permite NA, o usuário pode justificar com observação, foto verificada ou ambas. A tela mantém os dois controles disponíveis e mostra a pendência enquanto nenhuma justificativa estiver confirmada. Quando o item não permite NA, a API recusa a resposta. Resposta conforme permite observação e foto opcionais, mesmo se a regra exigir evidências em NC.

Pela decisão aceita na seção 5 da consolidação, novas versões exigem observação em NC em todas as perguntas. Foto em NC continua configurável por pergunta. O catálogo informa essa regra para a nova versão e mantém a regra de observação gravada nas versões antigas. Reenvio idêntico de publicação já registrada recupera o resultado histórico.

### Reconciliação indisponível (E5 / INT057)
Uma tentativa explícita de recarregar após conflito somente substitui a edição quando a consulta central termina com sucesso. Falha de rede conserva respostas, revisão e bloqueio de reenvio por conflito; nova consulta continua disponível.

### Antecipação offline necessária à UI027 — decisão de 17/12/2026
O usuário determinou antecipar a dependência offline da UI027 antes da E6. A execução preparada mantém os mesmos UUIDs de OS/revisão e a versão-base central. Edição, arquivos e fila são duráveis e segregados por ator/frente. Alternar local/servidor não consulta exemplos nem cria outra inspeção. Conteúdo torna-se imutável após início de envio; perda de ACK recupera o recibo. Conflito preserva material exportável e exige decisão explícita. Estado local, recebimento central e conclusão/PDF são distintos. A implementação começa pela preparação e edição de revisão existente; abertura sem rede e demais capacidades da E11 seguem rastreadas separadamente até suas provas.

### Contrato de continuidade antecipada da E5 — 18/12/2026

A abertura avulsa online grava sua intenção por ator/frente antes do POST. Após perder ACK e reabrir a página, a pessoa retoma os mesmos UUIDs. Não é permitido substituir o comando enquanto seu resultado for incerto. Recusa terminal (400/422) exige correção explícita; falha ao preservar a intenção impede o envio. Um recibo divergente não apaga o comando; resposta de contexto anterior não limpa outra abertura. O backend conserva a transação atômica OS/revisão/início.

- Preparar exige uma revisão corrente em rascunho, acesso online validado e armazenamento disponível. A cópia guarda perguntas, política de medidores, preparação, respostas e bytes das evidências existentes. A identidade do dispositivo é durável por ator/frente; operações anteriores conservam seus UUIDs.
- Uma transação IndexedDB preserva edição, bytes e operação. Conexões concorrentes disputam a versão local; a segunda edição recebe conflito, conservando a vencedora e a edição ainda presente na outra tela. Falta de espaço não pode anunciar salvamento.
- Respostas usam `SAVE_ANSWERS`; preparação e fotos reutilizam os endpoints idempotentes existentes. Processamento segue a ordem local e as versões-base originais. `SENDING` pode ser reenviado com a mesma identidade; `ACKNOWLEDGED` exige recibo persistido. Rejeição/conflito bloqueiam a fila até decisão explícita. Web Locks impede envio e descarte simultâneos entre abas.
- A interface mostra origem, base central, número de pendências e estado das operações. Exportar preserva o snapshot, os recibos e os arquivos em base64; uma edição da tela que divergir do conteúdo gravado é incluída separadamente como `edicaoNaoPersistida`.
- Descartar requer confirmação explícita e uma consulta central bem-sucedida. Arquiva as operações pendentes sem apagar os arquivos/recibos preservados nem alterar o servidor. Falha da consulta conserva o conteúdo local. Alternar para o servidor requer esgotar a fila e consultar o estado central.
- O build prepara somente o shell público (HTML, chunks, CSS, fontes e assets). Respostas de API não entram no Cache Storage. Depois de preparação explícita, um novo processo do navegador pode abrir a URL preparada sem rede e restaurar somente o ator/frente previamente selecionado. Sair remove a autorização local de restauração. Recusa central de autorização não permite fallback; cada envio revalida acesso no backend.
- Esta antecipação não cria OS/revisão sem conexão nem sela/confirma/emite PDF offline. Conclusão exige sincronização e permanece no fluxo central existente. A entrega proprietária desses aceites amplos é a **E11**, conforme a ordem E1–E12; referências antigas à E10 para offline são históricas.

## Tratamento central — E6, 26/12/2026

A consulta de uma NC recupera o ciclo corrente e todas as tentativas anteriores ordenadas por número, com ações, executor, instantes e decisão/verificador. Reprovação conserva o material da tentativa anterior; outra sessão consulta esses fatos diretamente por UUID, sem depender da resposta da submissão. A consulta é autorizada pela frente histórica da NC. Isso não implica liberação de uso.

A descoberta de NC não depende do histórico de uma única OS. A lista central aplica busca literal, equipamento, criticidade, responsável, estado e intervalo de abertura antes da paginação. O total corresponde ao recorte autorizado completo, inclusive com mais de 100 registros. Campos de busca/situação da aba de NC são restaurados pela URL. Gestor e técnico podem consultar o tratamento pelo UUID em `/nao-conformidades/{id}`; a API continua validando frente, versão, responsável e verificação independente.

No perfil MVP sem autenticação, atribuir responsável/prazo e aprovar/reprovar correção exigem o perfil operacional de gestor, inclusive em chamada HTTP direta. O técnico atribuído submete a intervenção e não verifica a própria tentativa. A ausência de login não elimina a validação do papel declarado/provisionado nem a frente histórica.

### Navegação do detalhe de NC

A E6 disponibiliza uma tela própria por UUID, reutilizando o mesmo tratamento em vez de criar um segundo fluxo. A lista de NCs e as correções atribuídas ao técnico apontam para esse detalhe. Os cards e registros prioritários da Visão Geral, na E9, devem abrir a mesma URL/identidade. A tela reúne origem, descrição, criticidade, responsável, prazo, ações/evidências, ciclos e decisões; a resolução permanece separada da liberação operacional.

### Comprovação da correção — INT062

Cada tentativa preserva descrição e executor, fotos PNG/JPEG verificadas e/ou justificativa de impossibilidade. NC alta/crítica exige foto de comprovação ou justificativa não vazia, de até 4000 caracteres, sujeita à decisão independente do gestor. A submissão congela ações, bytes e justificativa. A consulta recupera o material por ciclo; downloads revalidam frente/NC de origem. Uma tentativa reprovada não perde seu material na submissão seguinte. Legado sem esse conteúdo não recebe prova inventada; a exigência vale para novas submissões.

### Decisão operacional de liberação — INT066/INT067

Gestor registra liberação/bloqueio com UUID de comando, versão do equipamento, motivo e revisão corrente selada como fundamento. A decisão conserva ator, frente histórica, instante e vínculo de substituição. Não depende da conclusão do técnico, nem a conclusão depende da liberação. NC alta/crítica ativa impede registrar liberação. Um novo fato impeditivo supera a liberação anterior; resolver a NC ou reativar o cadastro não libera por consequência. A consulta informa estado efetivo e sua causa, distinguindo decisão humana de impedimento derivado. O histórico é autorizado pela frente da decisão e paginado antes da agregação.

O snapshot imutável guarda versões das NCs altas/críticas conhecidas ao decidir. Mudança posterior nessas identidades/versões conserva bloqueio mesmo depois do saneamento, até nova decisão explícita. Histórico de baixa posterior à decisão também impede reaproveitar a liberação após reativação. Isso preserva a decisão anterior sem reescrever fatos nem usar calendário como expiração.

### Reinspeção explicitamente vinculada — INT064

O gestor consulta inspeções posteriores à abertura da NC, concluídas, com revisão corrente selada/confirmada e resposta conforme do mesmo equipamento e UUID de item. A seleção revalida as frentes de origem e de destino. Vincular incrementa a versão da NC e registra ator/instante/histórico/outbox atomicamente, sem resolver a NC por consequência. Reenvio do mesmo par NC/resposta recupera o vínculo único, inclusive com versão-base anterior. Outra inspeção conforme sem vínculo não altera o tratamento. Aprovar/reprovar continua exigindo ciclo corrente e verificador diferente de todos os executores. Resposta e vínculo preservados permitem recuperar o resultado exato, mesmo após retificação posterior; uma nova vinculação exige uma revisão atualmente elegível.

### Ocorrências e filtros — INT060/UI029

A projeção de ocorrências tem como identidade o par resposta/NC em uma revisão; resposta NC sem NC materializada tem identidade própria e rótulo “Sem NC materializada”, sem criticidade inventada. Retificação pode registrar outra ocorrência da mesma NC; a lista de NCs continua contando essa NC uma única vez. A consulta global autorizada aplica busca literal, frente histórica, equipamento, criticidade, situação e período antes da paginação. Período de ocorrência usa o instante da resposta; período de NC usa abertura central. A tela conserva os critérios pela URL e percorre todas as páginas centrais antes de apresentar contagens; a consulta em andamento/erro não exibe o recorte anterior como atual. Ocorrência vinculada abre a NC exata; sem NC, abre sua revisão exata.

## E7 — caixa interna e preferências (27/12/2026)

Gestor e técnico consultam somente seus avisos, dentro das frentes ainda autorizadas. Cada aviso conserva evento/origem, destinatário UUID, fato e severidade; filtro e contagem precedem paginação. Marcar leitura exige ação explícita e é idempotente; consultar/abrir a lista não marca leitura. Outra pessoa não lê nem altera o aviso. Histórico permanece preservado ao desabilitar alertas.

Eventos de conclusão, NC/correção, agenda e decisão de uso têm destinatários e origem registrados na transação do proprietário. Inspeção concluída com NC recebe destaque e mantém vínculo para a revisão/NC exata. Relay preserva ordem por agregado; falha do broker mantém backlog e replay mantém um aviso por evento/destinatário. Offset é confirmado depois do commit da inbox. Eventos inválidos seguem para DLT; replay preserva identidade. Caixa criada, consultada e lida não comprovam push/e-mail.

Preferências centrais por ator: avisos no sistema e resumo de inspeções, com versão e recuperação de replay. Avisos desligados suspendem destaque automático/consulta periódica do badge; a caixa manual e o histórico permanecem. Resumo ligado disponibiliza uma consulta interna da situação das inspeções centrais na frente selecionada, com autorização por propriedade; desligado não apresenta o resumo. Não há envio externo nem horário/SLA inventado. Nome/perfil vêm da sessão/diretório; tema e autosalvamento continuam locais, segregados por ator/frente. Desabilitar autosalvamento não elimina a preservação obrigatória da cópia offline preparada.

Aceites iniciais: preferência salva por um ator não altera outro; replay idêntico recupera versão e carga divergente conflita; outra sessão recupera a opção. Caixa acima de 100 avisos conserva totais, filtros e leitura após recarga; revogar a frente oculta os avisos sem apagá-los. Consultas antigas são canceladas/descartadas na troca de ator. Resumo só conta registros centrais autorizados, sem multiplicação por anexos/NCs.

### Continuação E7 — consulta e falhas de preferências

A caixa aberta atualiza lista e resumo a cada 20 segundos, preservando os filtros e a página da URL. Uma consulta pendente impede sobreposição no mesmo recorte. Falha transitória mostra erro e permite recuperação no próximo ciclo ou pela ação manual; desmontagem/troca de contexto cancela o timer e descarta respostas antigas mesmo quando o transporte ignora o cancelamento. A preferência de avisos controla o contador automático no cabeçalho; a caixa aberta continua consultável.

Salvar configurações pode ter resultado parcial entre servidor e navegador: se o servidor confirmar e a persistência local falhar, a mensagem identifica as duas partes e conserva a versão central para retry. Sair ou mudar de contexto durante o envio impede que o retorno anterior grave preferências no namespace local novo. Conflito central preserva os valores editados e não grava a parte local.

A decisão de uso em Frota emite EQUIPMENT_RELEASED/EQUIPMENT_BLOCKED com origem na OS/revisão de fundamento, motivo e audiência UUID dos gestores da frente da decisão, congelada na transação. Reenvio do comando não produz outro evento. O aviso abre a revisão preservada; aprovação de correção e conclusão continuam decisões distintas.

Aviso documental: a primeira persistência de um PDF emite REPORT_AVAILABLE na mesma transação do documento, com OS/revisão exatas, agregado do documento e audiência do responsável pela inspeção e gestores da frente histórica, sem duplicar UUIDs. Reemissão recupera o PDF e não produz outro aviso. Falha da outbox impede confirmar a persistência do documento. O aviso abre a revisão preservada; descoberta e apresentação documental da E8 continuam seus aceites próprios.

Conflito de sincronização: quando o recibo CONFLICT possui origem central existente e autorizada, Sincronização emite SYNCHRONIZATION_CONFLICT para o ator proprietário do dispositivo, junto ao recibo. A origem vem do contrato público de Execução, com OS/revisão/frente históricas. O agregado do evento deriva do par dispositivo/operação; reenvio do recibo não cria outro evento. Se a origem não existe, o recibo é conservado sem fabricar um link. O aviso orienta resolução explícita e não anuncia aplicação do comando.

Em decisão de uso após transferência, a frente do aviso é a do registro preservado de liberação/bloqueio, enquanto a revisão de fundamento conserva a frente da inspeção. A inbox valida o evento contra a decisão exata por equipamento/versão/revisão/OS/tipo. Não deriva a frente do fato pela lotação atual. Abrir a revisão volta a validar o escopo histórico, inclusive se algum acesso tiver sido revogado depois do fato.

### Garantia de rascunho preparado ao desligar autosalvamento — fechamento E7

Na execução com cópia local preparada, alterar respostas/observações continua gravando snapshot e operação duráveis mesmo com “Salvar rascunho automaticamente” desligado. A preferência controla o rascunho comum; na execução central sem cópia local, desligar conserva edição pendente até ação de salvar. Só anunciar salvamento local após a gravação efetiva. O aceite inclui sair/reiniciar sem rede, recuperar edição/arquivos e sincronizar os mesmos UUIDs com a preferência desligada.
