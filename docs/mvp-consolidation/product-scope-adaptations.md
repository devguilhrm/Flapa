# Saga-senai — novo escopo funcional e adaptações

Documento de consolidação das respostas recebidas em 10/12/2026. Não executa alterações de código, banco ou ambiente. O estado implementado continua sendo o das migrations V1–V12 e dos contratos existentes.

Atualização de decisão em 12/12/2026: o usuário aceitou as propostas das seções 4, 5 e 7–12 na continuação da Feature 005. Nesses trechos, “proposta” passa a representar decisão aceita para implementação, conservando o texto original para rastreabilidade. PDF integra a entrega conforme a especificação da Feature 005. Infraestrutura de destino, carga, RTO/RPO e aceite formal externo continuam sem valores fornecidos; sua ausência não autoriza inventá-los. Para estado realmente implementado, consultar specs/005-mvp-full-integration/progress.md, tasks.md e migrations atuais.

Documentos complementares: [regras em apresentação](business-rules-presentation.md) e [banco, infraestrutura e deploy](database-infrastructure-deployment.md).

## 1. Legenda e autoridade das decisões

- **Definido:** resposta explícita do responsável, que orienta o próximo desenvolvimento.
- **Proposto:** solução para um ponto delegado à análise; precisa de aceite antes de implementação que altere regra de negócio.
- **Pendente:** falta dado ou definição. Não deve ser preenchido silenciosamente pelo programador.
- **Implementado:** comportamento conferido na codebase; não significa homologação da nova regra.

As respostas mais recentes orientam a evolução do produto. Os ADRs e testes anteriores continuam evidências históricas; não devem ser alterados para fingir que a nova regra já funciona.

P02 definiu a relação gestor/administrador → técnico, mas não identificou formalmente quem aceita a entrega pela empresa. Esse responsável continua pendente.

## 2. Escopo e plataforma

**Definido:** uma empresa, várias frentes; cadastro de equipamentos, checklists, agenda, inspeção com fotos, liberação, NC, documentos PDF, radar, offline, notificações, administração e análise de dados. Todas as funções atuais da interface precisam ser avaliadas para funcionamento real, sem exemplos misturados à operação.

**Direção recomendada:** aplicação web responsiva única, com experiências por papel: gestor em desktop/tablet e técnico em tablet/celular. Para offline, evoluir a mesma web para PWA com armazenamento local durável e sincronização. O APK nativo fica como alternativa futura se testes em dispositivos mostrarem necessidade de recursos não atendidos pela web. Não manter dois backends ou duplicar regras.

P05 mencionou APK e web; a resposta final D priorizou web para os dois papéis. Esta consolidação adota web como plataforma inicial e registra o APK como decisão futura, sem retirar o requisito offline.

**Conflito a resolver:** P06 citou PDF futuro, enquanto P01 o incluiu no escopo e G05 exigiu PDF para atendimento. Proposta: incluir PDF na entrega funcional; permitir conclusão da inspeção pelo técnico e geração durável com retry, mantendo atendimento da reserva pendente enquanto o documento obrigatório não existir.

## 3. Papéis e acesso

### Definido

- Gestor/administrador administra cadastros, gráficos, análises, reprogramação, cancelamento e liberação.
- Técnico vê suas inspeções e sua agenda; executa, conclui e confirma a própria execução.
- Técnico publica checklist.
- Gestor recebe conclusão normal e um aviso diferenciado quando houver NC.
- Login é individual.

### Adaptações

1. Separar papel, permissão de operação e escopo de dados. O atual `orders:read` por frente permite uma leitura mais ampla que “somente minhas inspeções”.
2. Filtrar lista, detalhe, downloads, eventos e replay por propriedade/atribuição, além da frente.
3. Reservar radar e demais gráficos ao gestor também no backend; esconder menu não basta.
4. Dar ao técnico acesso às referências necessárias para preencher e publicar checklist, sem conceder edição de equipamento.
5. Registrar atribuição do técnico e substituições, evitando tratar `criada_por_id` como único responsável operacional.
6. Esclarecer se uma pessoa pode acumular gestor e técnico. Até aceite, não conceder automaticamente poderes técnicos pelo papel de gestor.

**Proposta de conciliação de V07:** “todos podem baixar” significa usuários autenticados autorizados ao documento: gestor no seu escopo e técnico nas próprias inspeções. Download público ou de inspeções de outros técnicos contrariaria a restrição de acesso informada.

## 4. Cadastro e ciclo do equipamento

### Definido

Frota, patrimônio, placa, série, QR, fabricante, categoria, modelo, ano e frente devem estar representados. Placa se aplica ao cadastro solicitado e não deve ser reutilizada. Só gestor altera o cadastro. Reativação pertence ao escopo.

### Adaptações necessárias

- Acrescentar identificação complementar e ano; compatibilizar nomes do frontend com o contrato HTTP.
- Preservar números originais de série do fabricante. Para padronizar prefixos/dígitos por frente/frota, usar **código interno separado**, sem alterar a série física nem trocar o código automaticamente numa transferência.
- Preservar identificação de equipamento baixado, inclusive para impedir reutilização da placa.
- Criar comando de reativação com versão, motivo, ator e histórico. Reativar não deve liberar automaticamente a máquina para uso.
- Definir política de QR: proposta é localizar equipamento após login, sem funcionar como senha ou acesso público.
- Diferenciar quatro eixos: cadastro ativo/baixado; disponibilidade disponível/em manutenção; decisão liberado/bloqueado; situação parada/operando. Os dois últimos não são inferidos apenas de `ativo`.

**Decisão aceita em 15/12/2026:** placa, patrimônio, série, ano e código interno opcionais; patrimônio sem unicidade; série globalmente única (preservar a V14 aplicada); código interno livre e separado da série física. Transferência não troca esses identificadores automaticamente. Implementação e validação dos campos residuais seguem na E2.

**Decisão aceita em 15/12/2026:** disponibilidade e operação são declarações independentes, alteradas pelo gestor com motivo, versão e histórico. Registro sem declaração aparece como “Não informado”. Liberação é uma decisão distinta, tratada na E6.

### Explicação de E05 e E06

Transferir significa mover a máquina da frente Norte para a Sul. São questões distintas: quem pode ordenar a mudança e o que acontece com uma inspeção já marcada na Norte.

**Proposta:** gestor com acesso às frentes registra transferência imediata e motivo; históricos permanecem na frente original. Reservas futuras incompatíveis entram em pendência de reprogramação; ordens iniciadas não são apagadas nem transferidas silenciosamente. Não permitir retroatividade na primeira versão sem um procedimento de correção definido.

## 5. Checklist

- **Definido:** técnico elabora/publica; formulário por tipo de equipamento; condições conforme, NC e NA, com observação e imagem; rascunho é necessário; novas publicações não alteram execuções anteriores.
- **Adaptação:** criar rascunho central editável e versionado para autor/conteúdo; a publicação continua criando versão imutável.
- **Proposta:** “tipo de equipamento” corresponde inicialmente à categoria do modelo físico. Se dois modelos da mesma categoria precisarem de formulários distintos, criar associação explícita de elegibilidade por modelo, não filtro só por texto.
- **Adaptação:** filtros encadeados fabricante → categoria/modelo → equipamento → versões compatíveis, usando IDs e autorização do servidor.
- **Definido:** foto pode ser anexada em qualquer condição, inclusive conforme, para registrar estado da máquina.
- **Definido:** NA exige justificativa por observação e/ou foto.
- **Proposta:** NA aceita pelo menos uma das duas evidências de justificativa; NC exige observação e, quando configurado no item, foto. Anexar foto em conforme é opcional salvo regra do item aceita posteriormente.

Se a publicação ficar acessível aos técnicos, definir se o catálogo publicado é corporativo ou restrito à frente. **Proposta:** publicação corporativa por categoria, com autoria/auditoria e gestão de arquivamento pelo gestor. Isso ainda precisa de aceite porque afeta todos os técnicos.

## 6. Ordem de serviço = inspeção

**Definido:** ordem representa a inspeção realizada no equipamento, não uma execução de manutenção. Podem existir várias abertas para o mesmo equipamento. Gestor e técnico podem abrir; técnico executa e conclui.

### Estados de produto

| Estado | Fato que o caracteriza |
|---|---|
| Em aberto | Inspeção criada/atribuída, ainda não iniciada |
| Em andamento | Técnico acionou executar; início registrado |
| Concluída | Técnico confirmou a conclusão válida |
| Cancelada | Gestor decidiu cancelar conforme o fluxo aplicável |

Não haverá etapa genérica “aguardando validação” da inspeção. Isso não elimina a verificação de correções de NC nem a decisão de liberação do equipamento.

Rascunho é conteúdo ainda não finalizado e recuperável; sair da tela não conclui nem cancela. Se a execução já começou, o gestor continua vendo “em andamento”, com início e indicação do último recebimento central.

### Dados a preservar

Título, código, equipamento, frente, local, observação, operador, inspetor, checklist/versão, medições e horários. Dados de negócio são editáveis durante rascunho; datas/horas centrais não são editadas pelo usuário. Depois de concluída, correção do conteúdo usa retificação preservada.

Código de exibição não deve ser confundido com UUID. Horário capturado offline é uma declaração do dispositivo e deve ter proveniência, não ser apresentado como relógio central verificado.

## 7. Medições

**Definido:** horas decimais com duas casas; quilômetros inteiros com formatação de milhar na tela; nenhuma imposição arbitrária de teto operacional, mas valores inválidos, negativos e fora da capacidade numérica devem ser recusados. Recife é o fuso de negócio.

“Em todos os estados” é interpretado como possibilidade de capturar leituras ao longo do fluxo. **Proposta:** inserir eventos de medição durante preparação, execução e conclusão; nunca editar a linha selada de uma inspeção concluída. Correção posterior cria substituição auditável.

**Definido:** regressão exige correção; ordem do evento informado orienta sequência e leituras iguais são aceitas. Proposta técnica: nova leitura intermediária precisa respeitar predecessora e sucessora cronológicas; a última leitura exibida é a válida mais recente. Retry da mesma operação não cria outra medição. Conteúdo diferente exige nova operação e versão; “deixar a mais atual” não significa sobrescrever o histórico silenciosamente.

### Pesquisa sobre equipamentos encontrados no frontend

Foram encontrados exemplos Caterpillar 320 GC, Volvo EC220D e Komatsu WA200. Isso não equivale ao inventário real de produção.

Fabricantes descrevem operação/manutenção em horas: [Caterpillar 320 GC](https://www.cat.com/en_CA/products/new/equipment/excavators/medium-excavators/126504.html) e [Volvo CareTrack](https://www.volvoce.com/europe/services/caretrack/). A documentação oficial da [Komatsu WA200-8](https://www.komatsu.com/content/dam/komatsu/sales-and-marketing-documents/brochures/wheel-loaders/wa200/EN-WA200_8_AESS920_1226_V5.pdf) também apresenta informação de distância, portanto não é correto concluir que toda carregadeira usa somente horímetro.

**Proposta:** política de medidores por modelo/versão/configuração real, aprovada pelo gestor: horímetro como referência para as máquinas de construção identificadas; quilometragem quando o equipamento possuir medidor aplicável. Confirmar manual da máquina efetiva, pois a variante de WA200 do cadastro não foi especificada e a fonte Volvo não fixa todas as particularidades do EC220D.

## 8. Agenda e cancelamento

**Definido:** reserva compromete equipamento, inspetor e duração livre; gestor reprograma. Reserva vencida continua pendente até decisão. Técnico solicita cancelamento e gestor decide; não há cancelamento direto pelo técnico.

**Proposta para G03:** recusar sobreposição tanto do equipamento quanto do inspetor, sem exceção na primeira versão. Reservas do mesmo dia continuam distintas por UUID. Canceladas deixam de ocupar intervalo, mas permanecem no histórico.

Uma inspeção aberta manualmente tem origem **ROTINA**. Quando dirigida por NC, tem origem **OCORRÊNCIA**, com vínculo à NC e ao item/achado que precisa ser reavaliado. “Ocorrência” não cria módulo de manutenção física por inferência.

Atendimento da reserva exige inspeção compatível concluída e PDF emitido conforme G05. Se o PDF falhar, manter estado documental pendente e retry, sem perder a conclusão do técnico.

**Pendente:** confirmar se O08 cancela apenas a reserva ou também permite cancelar uma inspeção iniciada. Proposta: comandos separados; gestor decide cada um com motivo, preservando execução/documento já concluídos por invalidação/retificação, nunca exclusão.

## 9. Liberação e NC — proposta para os pontos delegados

### Liberação

- Gestor registra decisão operacional do equipamento com justificativa, ator e instante, vinculada à inspeção/revisão que a fundamentou.
- NC alta/crítica ativa é impeditiva: nova detecção bloqueia a possibilidade de liberar; fechamento da NC não libera sozinho.
- Decisão não expira por calendário, mas pode ser superada por nova decisão ou fato impeditivo. “Sem expiração” não significa ignorar problemas posteriores.
- Reativação cadastral e correção de NC não equivalem à liberação; o gestor a registra explicitamente.
- Erro em decisão cria nova decisão com motivo e vínculo de substituição, preservando o registro anterior.

### Tratamento de NC

Regras propostas por conveniência das respostas: técnico identifica uma ou várias NCs por resposta e define criticidade; gestor atribui técnico responsável e prazo, conduz prorrogação/reclassificação e acompanha pendências. Não inventar SLA fixo sem política da empresa.

Correção deve conter descrição; foto pode documentar o estado. Para NC alta/crítica, propõe-se foto de comprovação ou justificativa de impossibilidade sujeita ao gestor. O executor submete a tentativa; o gestor verifica o ciclo corrente. A pessoa que executou não pode verificar a própria intervenção, mesmo acumulando papel de gestor.

Uma reinspeção conforme pode comprovar resolução apenas quando vinculada explicitamente à NC, ao mesmo equipamento e ao achado/item correspondente. Um item qualquer conforme em outra inspeção não encerra todas as NCs. O gestor pode registrar saneamento manual com justificativa/evidência e autoria, usando o mesmo fluxo auditável de resolução; não é UPDATE livre no status.

Cada NC resolvida conta uma vez. Reprovação conserva tentativa, permite nova submissão e não apaga histórico. Reabertura por erro conserva a identidade e invalida a resolução corrente; recorrência real cria nova NC vinculada à anterior. Regras de contagem mensal da reabertura precisam constar da fórmula versionada.

## 10. Fotos, confirmação e PDF

**Definido:** PNG/JPEG, câmera ou galeria; confirmação pelo inspetor executor; conteúdo empresarial com identificação, medições, local, respostas, fotos/referências, NCs, liberação, inspetor, confirmação e logotipo. Retenção indeterminada e consulta por usuários autorizados.

O “sim” em V04 é interpretado como aceite da confirmação autenticada atual, sem novo certificado digital obrigatório. Se significar outro método de assinatura, é necessário explicitar.

**Conciliação proposta de V03 com histórico:** no rascunho o autor remove/substitui anexo e a exclusão sincroniza. Depois de concluir/confirmar, “apagar manualmente” retira de circulação por comando auditado ou retificação; não destrói bytes que compõem manifesto/PDF anteriores. Somente o DBA executa eliminação física conforme política ainda a definir. Não implementar apagamento irreversível por usuário comum.

O PDF inicial informa a decisão de liberação existente naquele instante ou “não registrada”. Uma decisão posterior pode gerar documento complementar/versionado; nunca alterar bytes já confirmados. Esse desenho evita exigir liberação antes da conclusão do técnico e preserva a sequência dos fatos.

## 11. Radar e análise de dados

**Definido:** gráficos e análise apenas para gestor; técnico/gestor podem fornecer dados. Mês fechado, sem metas nesta fase; causas sem tratamento de sinônimos. Resolução manual pelo gestor ou reinspeção conforme explicitamente relacionada qualifica o saneamento conforme proposta da seção 9.

Manter as fórmulas aceitas do ADR 003, mas evoluir a fonte: fatos de resolução rastreáveis podem alimentar a contagem, sem duplicar as declarações mensais já existentes. A regra precisa separar `DECLARADO` de `APURADO_POR_EVENTOS`, versão e origem.

Separar horas de operação e reparo. Nunca somar tempo de vários executores como se fosse tempo decorrido da mesma máquina, nem somar tempo de NC aberta como reparo ativo. Enquanto não existir coleta confiável de horas, manter entrada declarada e não fabricar denominadores.

**Proposta para R05:** retificação mensal por gestor, com motivo, versão-base e referência à amostra substituída; consultas contam somente versão vigente. Mudança em fato de mês fechado abre ajuste rastreável, em vez de recalcular silenciosamente um boletim já emitido.

Filtros propostos a partir de R07: frente histórica, equipamento, categoria, mês, causa e equipe/inspetor, sempre com detalhamento até origem. Gestor pode comparar frentes autorizadas; técnico não acessa endpoints analíticos diretamente.

## 12. Notificações — proposta derivada das respostas

| Fato | Destinatário | Tratamento |
|---|---|---|
| Inspeção concluída sem NC | Gestor da frente | Aviso normal |
| Inspeção concluída com NC | Gestor da frente | Aviso especial, contagem e maior criticidade |
| NC alta/crítica | Gestor e técnico responsável | Destaque de impedimento; evitar duplicidade por replay |
| Agenda atribuída/reprogramada | Técnico designado | Dados atualizados e link para reserva |
| Pedido de cancelamento | Gestor | Ação pendente, sem cancelar previamente |
| Decisão de cancelamento | Solicitante e responsável | Aceite/recusa com motivo |
| NC atribuída, prazo alterado ou tentativa reprovada | Técnico responsável | Ação necessária |
| Correção submetida | Gestor verificador | Pendência de decisão |
| Liberação/bloqueio | Gestor e técnico relacionado | Estado operacional atualizado |
| Conflito de sincronização | Autor e gestor quando exigir decisão | Conteúdo preservado para resolução |

Caixa interna é o canal inicial proposto. Push web pode ser habilitado quando houver configuração e consentimento; e-mail/resumo ficam condicionados ao requisito/provedor. “Notificação criada”, “enviada” e “lida” são estados distintos. Sem SLA ou horários de silêncio definidos, não inventar número de minutos nem prazo automático.

## 13. Histórico, administração e operação

**Definido:** auditar todos os fatos relevantes, retenção indeterminada; exclusão/exportação administrativa sob DBA; gestor/administrador responsável por restauração e aceite do ambiente. Origem de legado, política de correção histórica e separação demonstração/operação ainda não foram definidas.

**Proposta:** ambientes separados para desenvolvimento, homologação e produção; dados de exemplo nunca carregados automaticamente em produção. Correções de fatos aceitos geram nova versão/evento, não sobrescrita. Exportação administrativa é controlada, sem transformar visualização de gráficos em acesso direto ao banco.

“Sem tempo de indisponibilidade” é uma expectativa, não uma garantia já dimensionada. RTO, RPO, carga e infraestrutura ainda precisam de compromisso mensurável e ensaio. Não prometer indisponibilidade zero apenas por haver backup.

## 14. Plano de implementação por dependência

| Fatia | Mudança | Aceite mínimo |
|---|---|---|
| 1 | Papéis, usuário atribuído e autorização | Técnico não vê inspeção/arquivo alheio; gestor acessa análise |
| 2 | Cadastro, reativação e políticas de medidor | Identificação recuperada, placa preservada e medições válidas |
| 3 | Rascunho, início/conclusão e fotos | Reabrir a web recupera trabalho; gestor vê início central recebido |
| 4 | Agenda/pedido de cancelamento | Disputa de horário tem um vencedor; pedido não cancela sozinho |
| 5 | NC/liberação/resolução vinculada | Alta/crítica impede liberar; resolução não duplica contagem |
| 6 | Confirmação/PDF versionado | Documento e hash preservados; retry não duplica emissão |
| 7 | Web offline e reconciliação | Fechar/reabrir, perder ACK e concorrer preserva conteúdo |
| 8 | Radar/notificações/retificação | Somente gestor consulta análises; mês corrigido tem origem |
| 9 | Deploy/recuperação/homologação | Ambiente reproduzível, restauração comprovada e aceite registrado |

Cada fatia deve atualizar OpenAPI, matriz frontend–API–SQL, migrations e testes. A bateria anterior de 80 testes é baseline histórico; não demonstra nenhuma das novas regras ainda não implementadas.

## 15. Pontos que ainda precisam de aceite

1. PDF entra agora ou depois? O cumprimento de G05 depende dele.
2. Papéis acumuláveis e alcance de publicação de checklist entre frentes.
3. Campos obrigatórios, unicidades e formato interno de identificação/QR.
4. E05/E06: política proposta para transferência e reservas pendentes.
5. F03/F06 e NC: aceitar as propostas de decisão operacional e resolução auditável.
6. V03/V07: exclusão lógica histórica e download restrito ao escopo autenticado.
7. Duração suportada de offline, autenticação sem rede e retenção de recibos/cursor.
8. Política de horas, resolução em mês fechado e retificação do radar.
9. Provedor de identidade, infraestrutura, carga, RTO/RPO e aceite formal pela empresa.

Essas pendências delimitam decisões; não autorizam considerar todas as funções prontas nem aplicar automaticamente as tabelas do modelo alvo expandido.
