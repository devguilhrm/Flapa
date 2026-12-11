# Feature 005 — Integração funcional completa do MVP web

Estado: implementação em andamento; aceites ainda não homologados integralmente. Criada em 11/12/2026 na branch `feature/005-full-mvp-integration`, derivada de `feature-003`. Continuação da refatoração em [frontend-refactoring](../frontend-refactoring/final-report.md), sem reabrir suas tarefas concluídas.

## Objetivo e decisão de escopo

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
