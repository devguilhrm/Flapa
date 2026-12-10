# Questionário de regras de negócio — Saga-senai / FLAPA

Preparado em 10 de dezembro de 2026, a partir dos contratos implementados e das diferenças identificadas no frontend.

As respostas recebidas foram consolidadas em [funcionalidades e adaptações](mvp-consolidation/product-scope-adaptations.md), [apresentação das regras](mvp-consolidation/business-rules-presentation.md) e [banco/infraestrutura/deploy](mvp-consolidation/database-infrastructure-deployment.md). Esses documentos distinguem decisões explícitas, propostas para pontos delegados e perguntas ainda pendentes; as perguntas abaixo são preservadas para rastreabilidade.

**Objetivo:** transformar decisões do responsável pelo produto em regras, contratos, migrations e testes verificáveis. Este questionário não assume que todo campo demonstrativo da interface precisa virar coluna nem que todo recurso futuro pertence ao MVP.

## Como responder

Responda por ID, em qualquer ordem, sem precisar copiar todo o documento. Pode responder por blocos na conversa. Quando a resposta depender de um cenário, dê um exemplo concreto.

```text
F01: Supervisor decide a liberação.
F02: Enquanto houver NC crítica, não pode liberar.
M04: Regressão de horímetro é recusada; troca de medidor será futura.
P04: Ainda depende da empresa.
```

- `Confirmado`: decisão pronta para orientar implementação.
- `Proposta`: opinião que ainda precisa ser aceita pelo responsável.
- `Pendente`: falta definição; indique quem decide, se souber.
- `Fora do MVP`: não implementar nesta entrega.
- `Não se aplica`: explique brevemente quando a pergunta pressupuser um fluxo inexistente.

As alternativas são exemplos, não decisões já tomadas. Se nenhuma servir, descreva sua regra. Ausência de resposta não seleciona uma alternativa automaticamente. Não envie senhas, tokens ou outros segredos; na parte de ambiente, bastam nomes e referências não secretas.

### Comece por estas 15 decisões

| ID | Decisão que mais afeta a entrega |
|---|---|
| P01 | O que precisa funcionar na entrega e o que ficará como demonstração/futuro? |
| P02 | Quem tem autoridade para aceitar as regras? |
| A01 | Quais papéis de usuário existem? |
| A03 | Qual é o limite de acesso por frente? |
| E01 | Quais campos de equipamento são obrigatórios? |
| E02 | Onde patrimônio, placa e série precisam ser únicos? |
| O01 | Inspeção, ordem e manutenção são o mesmo fluxo ou fluxos distintos? |
| M04 | Como tratar leitura regressiva de medidor? |
| F01 | Quem libera o equipamento para uso? |
| F02 | Quais problemas impedem a liberação? |
| N04 | Qual evidência comprova a correção? |
| G03 | Quais recursos não podem ter horários sobrepostos? |
| R02 | Quem registra e confere os números do radar? |
| R05 | Como corrigir uma amostra mensal já registrada? |
| D01 | Qual ambiente e login real serão usados? |

Depois complete os demais blocos. As definições podem exigir novas perguntas; o documento deve evoluir com exemplos e decisões aceitas.

## Regras já aceitas: ponto de partida

Estas regras estão documentadas/implementadas. Não precisam ser decididas novamente para continuarmos; se alguma precisar mudar, cite o ID abaixo e explique o novo comportamento.

| Referência | Base atual |
|---|---|
| B01 | Usuário ativo e autorização contextual por frente nos fluxos operacionais |
| B02 | Checklist publicado e revisão selada preservam seu conteúdo |
| B03 | Retificação cria revisão nova e conserva conteúdo/documento anteriores |
| B04 | Reenvio com identidade/conteúdo compatíveis recupera resultado; não duplica o fato |
| B05 | Cliente com versão antiga recebe conflito, sem sobrescrita silenciosa |
| B06 | Verificador de correção é diferente do executor e decide sobre o ciclo corrente |
| B07 | Arquivo só vale como evidência após bytes aceitos; download exige autorização |
| B08 | Confirmação atual vincula usuário, intenção e hash; certificado digital não está implementado |
| B09 | Radar segue as fórmulas do frontend, conforme ADR 003: MTBF e MTTR por falhas resolvidas |
| B10 | Radar soma numeradores/denominadores, usa R(t) exponencial e distingue null de zero |
| B11 | Exemplos locais não entram nos totais operacionais centrais |
| B12 | Frente e outros snapshots históricos não são reescritos por mudança de cadastro |

Não confundir uma decisão de negócio com uma limitação atual. Por exemplo, a ausência de retificação de amostra é uma pendência de produto, não uma regra aceita de que o supervisor nunca possa corrigir um erro.

## P — Produto, escopo e aceite

**P01. Qual é o escopo exato desta entrega?** Classifique cada fluxo como `obrigatório funcional`, `demonstração identificada` ou `futuro`: cadastro, checklist, agenda, inspeção com fotos, liberação, tratamento de NC, PDF, radar, offline, notificações e administração.

**P02. Quem decide e quem aceita as regras?** Informe os papéis da empresa/equipe responsáveis. Pode haver alguém que propõe e outra pessoa que aprova.

**P03. Quais três cenários representam sucesso para a empresa?** Descreva como “usuário X realiza Y e obtém Z”, incluindo o dado/documento que comprova a execução.

**P04. Qual é o ambiente de uso inicial?** Uma empresa com várias frentes, ou várias empresas isoladas no mesmo sistema? Se houver várias empresas, elas compartilham algum cadastro?

**P05. Quais aparelhos e condições serão usados?** Navegador em computador/tablet/celular, APK e períodos típicos sem conexão. Separe necessidade desta entrega de plano futuro.

**P06. Quais funcionalidades demonstrativas da interface devem ser removidas, ocultadas ou transformadas em funcionalidades reais?** Identifique especialmente dados de exemplo, atividades de manutenção e configurações.

**P07. Qual é a condição formal de aceite?** Demonstração acompanhada, roteiro assinado, período de homologação ou outro processo? Quem registra pendências e decide se elas impedem a entrega?

## A — Identidade, papéis e acesso

**A01. Quais papéis existem de fato?** Exemplos: administrador, supervisor, inspetor/técnico, mantenedor, verificador e consulta. Um usuário pode acumular papéis?

**A02. Para cada papel, quais ações são permitidas?** Preencha a matriz mais abaixo ou descreva diferenças. “Administrador faz tudo” inclui decisões operacionais, ou apenas administração de cadastro/acesso?

**A03. Como funciona o escopo por frente?** Usuário vê somente frentes atribuídas? Há gestores com acesso a todas? Quem concede e remove esse acesso?

**A04. O que acontece ao remover uma frente do usuário?** Perde imediatamente acesso aos dados antigos dessa frente, conserva acesso ao que criou, ou há outra política? A política também precisa valer para downloads e relatórios.

**A05. Quem pode substituir responsável ou verificador ausente?** Exige justificativa, prazo, notificação e registro de quem fez a substituição?

**A06. Quem cria e desativa usuários?** O cadastro nasce no provedor de identidade ou na aplicação? Um usuário desativado ainda aparece identificado nos históricos?

**A07. Há exigência de especialidade/habilitação para atribuir manutenção ou verificar correção?** Se sim, quais qualificações e vencimentos precisam ser registrados?

**A08. O usuário pode operar simultaneamente em vários dispositivos?** Existe limite ou necessidade de revogar um dispositivo perdido?

### Matriz de permissões para preencher

Use `sim`, `não`, `próprios`, `frentes atribuídas` ou descreva exceção.

| Ação | Administrador | Supervisor | Inspetor | Mantenedor | Verificador | Consulta |
|---|---|---|---|---|---|---|
| Cadastrar/alterar equipamento | | | | | | |
| Publicar checklist | | | | | | |
| Agendar e reprogramar | | | | | | |
| Executar inspeção | | | | | | |
| Selar e confirmar revisão | | | | | | |
| Liberar/bloquear equipamento | | | | | | |
| Atribuir e alterar prazo de NC | | | | | | |
| Registrar correção | | | | | | |
| Aprovar/reprovar correção | | | | | | |
| Retificar documento | | | | | | |
| Registrar/retificar radar | | | | | | |
| Consultar/exportar indicadores | | | | | | |
| Administrar usuários/frentes | | | | | | |

A matriz não elimina B06: acumular papéis não autoriza verificar a própria execução.

## E — Equipamentos, identificação e lotação

**E01. Quais campos precisam existir e quais são obrigatórios?** Frota, patrimônio, placa, número de série, QR, fabricante, categoria, modelo, ano, frente e outros. Placa é aplicável a todas as categorias?

**E02. Qual a abrangência de unicidade de cada identificador?** Patrimônio único na empresa ou global? Placa pode ser reutilizada? Série é única globalmente ou por fabricante/modelo? O que fazer com legados duplicados?

**E03. O que o QR identifica e quem pode usá-lo?** Somente localizar cadastro após login, abrir preparação de inspeção ou consultar uma página pública limitada? O QR pode ser substituído ou revogado sem trocar a identidade da máquina?

**E04. Quem altera fabricante/categoria/modelo de um equipamento existente?** É correção cadastral ou mudança operacional? Exige motivo e interfere na escolha de checklists futuros?

**E05. Como é autorizada uma transferência entre frentes?** Uma pessoa com acesso às duas pode executar, ou origem solicita e destino aceita? Pode haver transferência com data passada?

**E06. O que acontece com reservas e trabalhos abertos ao transferir?** Permanecem na frente histórica, precisam ser reprogramados ou impedem a transferência? A base atual preserva histórico e não cancela automaticamente.

**E07. Quais motivos permitem baixar um equipamento e quem pode reativá-lo?** A baixa pode ocorrer com NC, ordem ou reserva pendente? Reativação faz parte do MVP?

**E08. Quais estados da máquina são distintos?** Ativa/baixada, disponível/em manutenção, liberada/bloqueada, parada/operando. Diga quais são cadastro e quais dependem de decisão ou fatos operacionais.

## C — Checklists e publicação

**C01. Quem elabora, revisa e publica um checklist?** Publicação pelo próprio autor é permitida ou exige outra pessoa?

**C02. Um checklist pode atender várias categorias?** A implementação atual usa uma categoria por modelo. Existe um caso real que exige outra cardinalidade?

**C03. Que tipos de pergunta são necessários nesta entrega?** Apenas conforme/NC/NA ou também texto livre, número, unidade, faixa, alternativa e medição? Dê exemplo de cada tipo indispensável.

**C04. Quando observação e foto são obrigatórias?** Só em NC, conforme criticidade, também em resposta conforme, ou em itens específicos independentemente da resposta?

**C05. Quando NA é permitido, é preciso justificar?** Há aprovação especial ou itens que nunca podem ser NA?

**C06. O que acontece se uma versão nova for publicada durante execução aberta?** A base preserva a versão já escolhida. Existe exigência de interromper/reiniciar inspeções em andamento em algum caso?

**C07. Existe preparação de checklist em rascunho no servidor?** Deve ser recuperada entre usuários/dispositivos antes da publicação ou basta envio integral da versão pronta?

**C08. Como selecionar checklist para o equipamento?** Operador escolhe entre compatíveis, agenda já fixa a versão ou a categoria impõe um único formulário? Pode executar mais de um na mesma ordem?

## O — Ordem, inspeção e manutenção

**O01. O que cada nome da interface representa?** “Inspeção”, “ordem de serviço” e “ordem de manutenção” são o mesmo trabalho ou processos distintos? Descreva início, fim e responsável de cada um.

**O02. Pode haver mais de uma ordem aberta para o mesmo equipamento?** Se sim, em quais situações? Uma máquina pode ter inspeção e intervenção simultâneas?

**O03. Quem pode abrir uma inspeção e em quais condições?** Somente se agendada, também avulsa, durante bloqueio, ou apenas com equipamento ativo e disponível?

**O04. Quem responde e quem pode continuar a execução?** Um inspetor por ordem, vários colaboradores ou substituição formal? Como identificar autoria de respostas alteradas por outra pessoa?

**O05. O que significa cada estado visível?** Rascunho, em andamento, aguardando validação, concluída e cancelada. Para cada um, diga qual fato permite entrar/sair. Não presumir que os enums atuais do backend já correspondem a todos eles.

**O06. Quando considera a inspeção concluída?** Na selagem, confirmação, validação de supervisor ou emissão do documento? Diferencie conclusão do preenchimento e liberação da máquina.

**O07. Quais informações gerais devem ser preservadas?** Título/código, local, observação geral, operador, condições da inspeção e horários informados. Informe quais são editáveis no rascunho e quais devem aparecer no PDF.

**O08. Quem pode cancelar, até qual etapa e com qual motivo?** O cancelamento de uma ordem já selada deve ser recusado, gerar invalidação registrada ou outro fluxo? O que ocorre com NCs/documentos relacionados?

## M — Medições, horímetro, quilometragem e horários

**M01. Quais categorias usam horímetro e quais usam quilometragem?** Os dois podem ser exigidos na mesma revisão? Ausência é permitida em alguma categoria?

**M02. Quando a medição é registrada?** Preparação, conclusão, ambas ou várias ao longo da ordem? Quem pode corrigi-la antes de selar?

**M03. Qual precisão e unidade são aceitas?** Exemplo: horas decimais com duas casas, horas/minutos, quilômetros inteiros ou decimais. Há limites plausíveis por categoria?

**M04. Como tratar valor menor que a última leitura central?** Recusar; aceitar com justificativa; ou exigir evento formal de troca/reset do medidor? Dê um exemplo de exceção real.

**M05. Qual leitura serve de referência quando inspeções chegam fora de ordem por falta de conexão?** Ordem do evento informado, recebimento central ou conferência explícita? Como tratar leituras iguais?

**M06. Qual horário o usuário pode informar?** Início/fim no dispositivo, execução real ou lançamento retroativo. Qual atraso máximo é aceito e quem autoriza lançamento fora desse limite?

**M07. Qual fuso vale para datas de negócio?** Frente tem fuso próprio ou todos usam America/Sao_Paulo? Como apresentar eventos próximos da meia-noite sem alterar o instante central?

## F — Conclusão, verificação e liberação de uso

**F01. Quem decide liberar ou bloquear o equipamento?** Supervisor/verificador, inspetor ou regra automática? A decisão exige um segundo usuário?

**F02. Quais achados impedem liberação?** Qualquer NC, apenas críticas/altas, itens específicos ou avaliação humana? Quais situações admitem liberação com restrição?

**F03. A decisão vale para a revisão ou para o estado operacional da máquina?** O que acontece quando outra inspeção ou NC posterior identifica risco?

**F04. Quais dados acompanham a decisão?** Justificativa, restrição, validade, responsável, evidência e instante. Alguma decisão precisa de prazo para expirar?

**F05. Como desbloquear depois da correção?** Aprovar todas as NCs impeditivas basta, ou alguém registra nova liberação? Há necessidade de nova inspeção?

**F06. Como corrigir uma decisão equivocada?** Nova decisão com motivo e histórico, retificação da revisão ou outro processo? Quem é avisado e qual documento continua válido?

## N — Anomalias, NCs e tratamento

**N01. Uma resposta NC pode gerar várias ocorrências?** Cada componente/defeito é uma NC independente ou um problema pode reunir várias respostas?

**N02. Como escolher criticidade?** Critério escrito por componente/defeito, matriz de impacto/probabilidade ou escolha fundamentada do inspetor? Quem pode reclassificar depois da selagem?

**N03. Quem atribui responsável e define prazo?** Há SLA por criticidade? Prazo inclui dias corridos ou úteis, pode ficar vazio e quem pode prorrogá-lo?

**N04. O que comprova a correção?** Texto, foto antes/depois, arquivo, medição, peça substituída ou documento. Quais são obrigatórios por tipo/criticidade?

**N05. O ciclo aceita uma ou várias ações e executores?** Existe trabalho parcial salvo antes da submissão? Como lidar com espera de peça ou serviço terceirizado?

**N06. Como funciona a substituição do verificador?** Além de ser diferente do executor, precisa de especialidade, papel, frente e alguma independência hierárquica?

**N07. Que justificativa/evidência é exigida ao reprovar?** Há limite de tentativas, escalonamento ou alteração automática de prazo/criticidade?

**N08. Quando uma NC pode ser cancelada ou reaberta?** Erro de registro, duplicidade e recorrência são situações diferentes? Reabrir conserva a identidade anterior ou nova ocorrência cria outra NC vinculada?

**N09. Quais informações o verificador precisa ler antes de decidir?** Origem, respostas/fotos, intervenção, executor, decisões anteriores e documentos. Qual detalhe também deve estar disponível para auditoria?

## G — Agenda, responsáveis e conflitos

**G01. O que uma reserva compromete?** Equipamento, inspetor, mantenedor, frente, checklist/versão e duração. Quais são obrigatórios?

**G02. A duração é fixa, sugerida pelo checklist ou livre?** Existe tolerância de atraso e intervalo de preparação/deslocamento entre atividades?

**G03. Quais sobreposições devem ser recusadas?** Mesmo equipamento, mesmo inspetor, mesmo mantenedor ou todos? Trabalho em equipe e atividades paralelas possuem exceções?

**G04. Quem pode reprogramar e até quando?** Precisa motivo, consentimento do responsável e notificação? Como preservar o horário originalmente combinado?

**G05. O que caracteriza atendimento?** A base exige ordem compatível com revisão selada. É necessário confirmar, validar ou emitir PDF também?

**G06. Como tratar inspeção avulsa e ausência?** Avulsa pode atender uma reserva existente? Uma reserva vencida é atraso, falta, cancelamento automático ou pendência até decisão?

**G07. Como tratar manutenção planejada no frontend?** É reserva de intervenção, execução de NC ou ordem própria com atividade e checklist? Quais regras diferem da inspeção?

## V — Evidências, confirmações e documentos

**V01. Quais tipos de arquivo precisam ser aceitos?** PNG/JPEG atuais bastam ou há PDF, vídeo e outros formatos? Defina limites de quantidade e tamanho por operação.

**V02. Fotos precisam ser capturadas na hora ou podem vir da galeria?** Existe exigência de data, geolocalização ou legenda? Esses dados são declarações do usuário ou precisam de verificação específica?

**V03. Em qual momento pode remover/substituir evidência?** Antes da selagem, antes de submeter correção ou somente por nova revisão/ciclo? Como registrar engano sem apagar conteúdo histórico?

**V04. A confirmação autenticada atual atende ao aceite da empresa?** Se faltar algo, especifique desenho manuscrito, múltiplos signatários ou certificado e a finalidade exigida. Não presumir equivalência entre os métodos.

**V05. Quem deve confirmar e em que ordem?** Executor, supervisor e/ou operador? Uma confirmação pode ser retirada ou substituída? Qual documento fica válido nesse caso?

**V06. O PDF precisa conter o quê?** Identificação, medições, local, respostas, fotos embutidas ou referências, NCs, decisão de liberação, confirmação e logotipo. Dê um modelo aprovado, se houver.

**V07. Quem pode baixar/compartilhar o documento e por quanto tempo?** Apenas usuários autorizados ou existe destinatário externo com acesso limitado? Qual a política para documentos retificados?

## S — Offline, sincronização e conflitos

**S01. Quais operações precisam funcionar sem conexão nesta entrega?** Preparar, responder, fotografar, classificar, corrigir, confirmar, consultar histórico ou apenas algumas delas?

**S02. Por quanto tempo o cliente precisa operar desconectado?** Horas, dias ou semanas; e qual volume de equipamentos/arquivos precisa levar?

**S03. Como o usuário entra e continua trabalhando sem internet?** Precisa autenticar antes da saída? Quando a autorização local deve expirar e o que acontece com edições ainda não enviadas?

**S04. Como resolver conflito de conteúdo?** Exibir local e central para escolha, mesclar itens não conflitantes ou outro fluxo explícito? Quem pode decidir quando os dois usuários têm o mesmo papel?

**S05. O que fazer com trabalho offline após transferência, revogação ou desativação?** Preservar para análise, permitir reassociação autorizada ou rejeitar envio mantendo cópia local? Não substituir a política central silenciosamente.

**S06. Como tratar foto interrompida e falta de espaço no dispositivo?** Precisa retomar upload de partes? O usuário pode continuar respondendo, e como saber que o servidor ainda não recebeu o arquivo?

**S07. Qual confirmação visual distingue salvo localmente, recebido e concluído?** Em que momento a fila pode ser removida e qual histórico de erro deve permanecer consultável?

## R — Radar, Pareto e fonte das métricas

As fórmulas B09/B10 continuam aceitas. Este bloco define a qualidade e o ciclo de vida dos dados que as alimentam, sem reabrir a decisão matemática por omissão.

**R01. O que conta como “falha resolvida” na declaração mensal?** Defina com exemplo o evento e o mês de atribuição. Distinguir falha de NC, ação corretiva e manutenção preventiva.

**R02. Quem registra e quem confere operação, reparo e falhas?** O mesmo supervisor pode declarar e aprovar? Existe boletim, sistema ou documento que será a fonte oficial?

**R03. O mês é calendário fechado ou pode ser parcial?** Quando os números ficam disponíveis e quando deixam de ser editáveis por um fluxo de retificação?

**R04. O que exatamente significam as horas?** Operação efetiva, equipamento disponível, reparo ativo ou parada total. Como evitar somar horas simultâneas duas vezes ou ultrapassar capacidade plausível do mês?

**R05. Como corrigir uma declaração mensal?** Substituição versionada com motivo, solicitação aprovada ou outro processo? Quem pode corrigir e quais relatórios precisam identificar a mudança?

**R06. Quais nomes de causa são permitidos?** Texto livre atual, catálogo controlado ou vínculo com classificação existente? Sinônimos como “vazamento” e “vazamento hidráulico” devem ser agrupados por alguém?

**R07. Quais filtros e detalhamentos são essenciais?** Frente histórica, equipamento, categoria, mês, causa e equipe. Quem pode comparar várias frentes e quais registros precisa abrir a partir de um gráfico?

**R08. Há metas e alertas aprovados?** Limites de MTBF, MTTR, disponibilidade ou horizonte R(t), por categoria/equipamento. Quem configura e desde quando uma meta passa a valer?

## T — Notificações e comunicação

**T01. Quais acontecimentos precisam notificar alguém?** Atribuição, prazo próximo/vencido, submissão, reprovação, aprovação, bloqueio, agenda alterada e falha de sincronização. Defina destinatários por acontecimento.

**T02. Quais canais são obrigatórios?** Caixa interna, push, e-mail ou outros. Qual canal faz parte desta entrega e qual depende de contratação/provedor?

**T03. Quais mensagens são obrigatórias e quais o usuário pode desativar?** Relacione às preferências já existentes na tela; salvar preferência não deve fingir que o canal foi implementado.

**T04. Qual prazo de entrega e política de repetição são aceitáveis?** Há horários de silêncio, resumo diário, escalonamento ou prazo para abandonar uma tentativa e registrar falha?

**T05. O que a empresa chama de “notificado”?** Registro criado, provedor aceitou, aparelho recebeu ou usuário leu? Essas etapas precisam ser distintas no produto?

## H — Histórico, retenção e dados legados

**H01. Quais fatos devem ser auditados e consultados na interface?** Alteração cadastral, transferência, prazo, responsável, medição, liberação, retificação, login e acessos a documentos. Defina os indispensáveis.

**H02. Por quanto tempo preservar ordens, fotos, PDFs, notificações, amostras e recibos offline?** Há períodos diferentes por tipo e necessidade de arquivamento?

**H03. Como tratar cadastro errado versus fato histórico errado?** Qual correção exige motivo, aprovação e nova versão? A tela deve mostrar valor atual, histórico ou ambos?

**H04. Quais dados antigos precisam entrar no MVP?** Origem, volume, qualidade, identificadores e documentos existentes. Há registros sem autoria/data confiáveis que precisam ser identificados como legados?

**H05. Quem decide sobre exclusão e exportação?** Há processo de solicitação, anonimização ou preservação histórica que a empresa já utiliza? Identifique o responsável por fornecer a política aplicável.

**H06. Como separar demonstração de operação?** Ambientes separados, identificação explícita de dados ou outro processo? Quem pode importar dados e conferir que exemplos não foram somados aos indicadores reais?

## D — Ambiente, integração e aceite técnico

Este bloco é de entrega e configuração, não de domínio. Ele evita implementar um login ou canal fictício como se estivesse homologado.

**D01. Qual ambiente receberá a primeira entrega?** Endereço do frontend/API, responsável pelo servidor, banco e provedor de identidade. Informe issuer e client ID públicos quando existirem, sem credenciais secretas.

**D02. O login será individual, corporativo/SSO ou outro?** Existe recuperação de acesso e administrador inicial definidos? Quem pode configurar os escopos no provedor?

**D03. Quantas pessoas, máquinas e inspeções são esperadas?** Informe ordem de grandeza e quantidade típica de fotos para dimensionar testes e armazenamento.

**D04. Quanto tempo de indisponibilidade e de perda de dados é aceitável?** Por exemplo, quanto tempo para restaurar e até qual ponto recuperar. O responsável pela infraestrutura precisa aceitar esses objetivos.

**D05. Quem executa backup e quem comprova restauração?** Existe ambiente dedicado para ensaiar sem afetar a operação?

**D06. Qual é o roteiro final de homologação?** Quais pessoas vão executar, quais dados podem usar, quais falhas impedem aceite e onde ficam registrados os resultados?

## Como transformar respostas em implementação

Para cada decisão aceita, preencher uma linha como esta:

| Pergunta | Regra aceita | Frontend afetado | Contrato HTTP | Persistência/fórmula | Cenários de teste |
|---|---|---|---|---|---|
| Ex.: M04 | Descrever a política efetivamente escolhida | Preparação da inspeção | Comando e erro esperados | Leitura anterior + medição/contexto | Sucesso, regressão, concorrência e envio fora de ordem |

Não basta “adicionar campo no SQL”. Precisamos saber quem informa, quando muda, quem consulta, como corrigir e como preservar o passado. Algumas respostas exigirão migration; outras, adaptação de DTO, consulta, fórmula ou estado visual.

### Exemplos de regras testáveis

Os exemplos abaixo mostram o formato de aceite e não selecionam uma política ainda pendente.

```text
Dado um usuário sem acesso à frente Sul,
quando consultar uma evidência de uma ordem dessa frente,
então o servidor recusa o download, mesmo que ele conheça o UUID.

Dada a política de medição que vier a ser aceita em M04/M05,
quando chegar uma leitura retroativa,
então o sistema aplica essa política sem apagar a leitura central anterior.

Dada uma liberação operacional que vier a ser definida em F01–F06,
quando ocorrer um achado impeditivo,
então a decisão, o ator e o histórico seguem a regra aceita,
sem deduzir automaticamente que selar a revisão libera a máquina.
```

### Registro de decisão para preencher depois

```text
ID da pergunta:
Resposta e estado (confirmado/proposta/pendente/fora do MVP):
Responsável pela decisão (papel):
Exemplo de sucesso:
Exemplo de recusa:
Exceções e quem pode autorizá-las:
Dados/documentos que precisam sobreviver a correção ou cancelamento:
Impacto em legado e clientes offline:
```

## Referências para responder com o código aberto

- [Guia mestre de estudo e apresentação](guia-mestre-apresentacao-backend.md).
- [Escopo implementado e limites](features.md).
- [Contrato HTTP](api-guide.md).
- [Algoritmos](algorithms.md) e [decisão do radar](adr/003-radar-frontend-formulas.md).
- [Estado do projeto](../PROJECT-STATUS.md).
- [Coleção das entidades do banco](database/entities/README.md).

As respostas aceitas devem atualizar as especificações das features e os ADRs quando houver decisão duradoura. Este documento é instrumento de esclarecimento, não prova de homologação nem autorização para alterar o significado de regras ainda pendentes.
