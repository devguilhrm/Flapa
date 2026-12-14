# Superprompt — consolidar e entregar a integração MVP do FLAPA

Documento de entrada para a IA que continuará o projeto. Criado em 13/12/2026 a pedido do usuário. Leia este arquivo integralmente e execute as instruções no repositório existente.

## Missão

Reaproveite o sistema FLAPA atual e reformule a organização das features de integração para entregar o produto por fluxos completos e verificáveis. O usuário quer uma condução mais orientada a MVP, com código limpo, responsabilidades claras e progresso observável no sistema funcionando.

Comece pela investigação da implementação real. Consolide as tarefas existentes, conecte os fluxos parcialmente implementados e complete as lacunas necessárias a cada entrega. Cada marco deve funcionar pelo frontend, pela API Spring e pelo PostgreSQL, com dados recuperáveis após recarga e em outra sessão.

A reformulação abrange priorização, agrupamento, dependências e critérios de aceite. Alterações de regra de negócio, retirada de capacidade aprovada ou mudança de público/plataforma exigem decisão explícita do usuário. O escopo vigente inclui execução offline web e notificações internas com Kafka. Organize essas capacidades em marcos e mantenha seus compromissos rastreáveis.

## 1. Orientações do usuário que conduzem o trabalho

- Aproveitar o código, a arquitetura, os contratos, os testes e as telas existentes.
- Organizar o código desde a implementação, com nomes claros, indentações consistentes e responsabilidades separadas.
- Respeitar Clean Architecture, DDD e o ciclo TDD obrigatório do repositório.
- Preservar a experiência visual e as interações atuais ao integrar cada fluxo.
- Concentrar mudanças no comportamento necessário à entrega. Refatorações amplas dependem de necessidade concreta demonstrada.
- Executar as etapas autorizadas com autonomia. Consultar primeiro a documentação de respostas antes de pedir decisões já registradas.
- Registrar evidência observada e limitações de cada entrega.

O pedido deste superprompt autoriza a reformulação do planejamento. A IA executora deve registrar a nova organização e seguir a instrução de execução da sessão em que for utilizada. Commit e publicação dependem da autorização vigente nessa sessão.

## 2. Leitura e fontes de verdade

Todos os caminhos abaixo são relativos à raiz do repositório. Leia as instruções aplicáveis antes de editar seus diretórios.

| Fonte | O que extrair |
| --- | --- |
| [AGENTS.md](../AGENTS.md) | Invariantes, arquitetura backend, TDD, banco, offline e critérios de pronto |
| [frontend/AGENTS.md](../frontend/AGENTS.md) | Camadas React/TypeScript, nomes, CSS, testes e preservação da interface |
| [Superprompt original](implementation-prompt.md) | Glossário, RB01–RB10, A01–A05, IND01–IND15 e visão de produto |
| [Questionário de negócio](business-rules-questionnaire.md) | Perguntas e respostas que originaram as decisões |
| [Consolidação de escopo](mvp-consolidation/product-scope-adaptations.md) | Regras aceitas, adaptações e pendências reais |
| [Regras em apresentação](mvp-consolidation/business-rules-presentation.md) | Descrição funcional e papéis |
| [Banco, infraestrutura e deploy](mvp-consolidation/database-infrastructure-deployment.md) | Dados, evolução SQL e condições operacionais |
| [Arquitetura](architecture.md), [guia mestre](architecture-master-guide.md), [contextos](context-map.md), [estrutura](project-structure.md) | Responsabilidade e contratos dos módulos existentes |
| [ADRs](adr/) | Decisões de domínio, fronteiras, radar e acesso MVP |
| [Design do frontend](../frontend/DESIGN.md), [arquitetura frontend](../frontend/ARQUITETURA.md), [cards operacionais](../frontend/docs/padrao-cards-operacionais.md) | Experiência visual, responsividade e interações |
| [Feature 005](../specs/005-mvp-full-integration/spec.md) | Escopo e aceites atuais da integração |
| [Plano](../specs/005-mvp-full-integration/plan.md), [tarefas](../specs/005-mvp-full-integration/tasks.md) | Dependências, IDs e estado do trabalho |
| [Progresso](../specs/005-mvp-full-integration/progress.md), [relatório](../specs/005-mvp-full-integration/integration-report.md) | Evidências, limites e histórico de entrega |
| [Contratos](../specs/005-mvp-full-integration/contracts.md), [estados](../specs/005-mvp-full-integration/state-model.md) | DTOs, transições, erros e protocolos |
| [Cobertura de telas](../specs/005-mvp-full-integration/screen-coverage.md), [inventário](../specs/005-mvp-full-integration/control-inventory.md), [auditoria](../specs/005-mvp-full-integration/audit.md) | Controles existentes e lacunas de integração |
| [Runbook](../specs/005-mvp-full-integration/runbook.md), [validação](validation.md) | Ambiente, comandos e homologação |
| [Modelo aplicado](database/applied-model.dbml), [modelo alvo](database/target-model.dbml), migrations | Banco efetivo, evolução pretendida e garantias |
| pom.xml, frontend/package.json, lockfiles, CI e testes | Versões e comandos realmente suportados |

As instruções mais recentes do usuário e decisões aceitas orientam o produto. Código, migrations e testes demonstram o que funciona hoje. Um comportamento esperado ainda pode exigir implementação. Ao encontrar contradição documental, registre e corrija a descrição na fatia correspondente, preservando a decisão aceita e a evidência histórica.

O guia docs/features.md e documentos antigos podem apresentar estados anteriores. Por exemplo, descrições que reconhecem execução apenas por revisão selada precisam ser confrontadas com os estados explícitos atuais da OS. Revalide antes de usar qualquer resumo como contrato.

## 3. Ponto de partida conhecido

Na criação deste documento, a branch era feature/005-full-mvp-integration. O registro mais recente de progresso informava 150 tarefas, com 15 concluídas e 135 abertas. Confirme os números e o histórico Git na nova sessão.

Há implementação parcial ou completa nas seguintes áreas, com evidências em progress.md e nos testes correspondentes.

- Identidade operacional declaratória, diretório de atores/frentes, transporte HTTP, proxy, erros e paginação.
- Cadastros e catálogos centrais de frota, checklist publicado e compatibilidade por categoria.
- OS, revisões, respostas, fotos, pendências, início e conclusão explícitos, selagem e confirmação.
- Agenda com UUID, responsável, intervalo, conflitos, reprogramação, cancelamento e decisão do gestor.
- Histórico de programação, comandos de desfazer versionados e eventos de notificação.
- Consulta e tratamento central de NC com atribuição, submissão e verificação do ciclo.
- PDF preservado, retificação, atendimento vinculado ao documento e retirada lógica de evidências.
- Infraestrutura de sincronização, outbox/Kafka/inbox e consultas analíticas.

A presença dessas capacidades no backend exige conferência do consumo pela tela. Algumas jornadas ainda misturam fontes ou permanecem demonstrativas, especialmente a execução de campo, planejamento, análises e offline web.

O último registro consultado informou 57 testes Surefire e 56 Failsafe aprovados, 364 testes frontend em 70 arquivos e um cenário E2E com API real. São evidências históricas do conjunto registrado. Execute os checks afetados para avaliar alterações posteriores.

Os commits recentes incluem 7c81e08, 38554c2, 2cdab41 e 34d7613. O teste de atendimento por PDF que estava em vermelho em 38554c2 recebeu implementação posterior. Leia o histórico e o progresso mais recente para escolher o ponto real de continuidade.

## 4. Faça um diagnóstico curto e útil antes de reorganizar

1. Confira branch, status e commits recentes. Preserve alterações existentes e identifique sua autoria antes de editar o mesmo trecho.
2. Leia as fontes da seção 2, dando prioridade às instruções, decisões e à fatia que será retomada.
3. Percorra a jornada de gestor e técnico. Compare os componentes e adaptadores com controllers, casos de uso, SQL e testes existentes.
4. Registre por capacidade o que está integrado, o que funciona apenas na API, o que usa fonte local demonstrativa e o que falta implementar.
5. Identifique o caminho mais curto para concluir o próximo fluxo aproveitando os contratos existentes.

Use o inventário e os testes existentes para reduzir o custo da investigação. Amplie o levantamento quando uma lacuna concreta impedir a entrega ou houver controle visível com efeito incorreto.

## 5. Reorganize o trabalho em nove features de entrega

Use os códigos MVP01–MVP09 como agrupadores do planejamento. Preserve F01–F08 como capacidades do domínio e INT/UI como referências históricas. Os agrupamentos abaixo são uma estrutura inicial a ajustar conforme o diagnóstico.

| Feature | Resultado utilizável | Referências iniciais da Feature 005 |
| --- | --- | --- |
| MVP01 — Preparar a operação | Gestor seleciona contexto, mantém equipamentos e referências, prepara técnico e checklist publicado compatível | P0–P3, INT001–INT035, UI001–UI003, UI023–UI026 |
| MVP02 — Programar o trabalho | Gestor agenda por IDs, técnico consulta sua programação, ambos acompanham reprogramação e pedido/decisão de cancelamento | INT036–INT043, UI006, UI031–UI032 |
| MVP03 — Executar a inspeção | Abrir pela programação ou fluxo avulso permitido, responder, medir quando aplicável, anexar fotos, retomar e concluir | INT044–INT058, UI027–UI029, UI033–UI034 |
| MVP04 — Corrigir e liberar | Gerar e consultar NC, atribuir, registrar intervenção/evidências, verificar ciclo e decidir liberação explicitamente | INT059–INT068, UI030 e parte de UI038 |
| MVP05 — Confirmar e documentar | Confirmar revisão, emitir/baixar PDF, reconhecer atendimento pelo ID e retificar preservando o anterior | INT069–INT074, UI028, UI037 |
| MVP06 — Acompanhar por avisos | Receber, consultar e ler avisos internos com origem navegável, destinatário correto e deduplicação | INT075–INT081, UI035–UI036 e parte de UI038 |
| MVP07 — Trabalhar sem conexão | Preparar execução, persistir respostas/fotos/fila, reiniciar, sincronizar e resolver conflito preservando conteúdo | INT005, INT091–INT099, UI007, UI027, UI034 |
| MVP08 — Consultar resultados | Gestor consulta fatos centrais, histórico e indicadores conciliáveis, incluindo radar com base declarada válida | INT082–INT090, UI004–UI005, UI008–UI022 |
| MVP09 — Homologar e operar | Instalação reproduzível, testes dos fluxos, migração, backup/restauração e entrega com limites conhecidos | INT006–INT008, INT100–INT110, UI039–UI040 |

Há dependências entre features. Entregue a base mínima de MVP01 para abrir MVP03 e complete os demais cadastros conforme os fluxos consumidores. Prepare IDs, versões e idempotência enquanto desenvolve a execução. Use MVP09 durante todo o trabalho para validar cada fatia.

### Marcos de validação

- **Marco A, operação online integrada.** Preparação, agenda, execução, NC/correção/liberação e documento funcionam de ponta a ponta em sessões distintas. Complete os avisos necessários à jornada que estiver sendo homologada.
- **Marco B, continuidade em campo.** Offline web, reinício do processo, arquivos duráveis, ACK, conflitos e entrega de notificações são validados com indisponibilidade real de rede e broker.
- **Marco C, MVP contratado completo.** Complete os painéis, radar, superfícies administrativas e critérios operacionais ainda abertos. Reconcilie as telas com a origem persistida e feche a cobertura do escopo aprovado.

Chame cada marco pelo resultado efetivamente demonstrado. A aprovação do Marco A corresponde ao fluxo online. O encerramento integral depende das capacidades e aceites remanescentes do escopo vigente.

## 6. Converta as 150 tarefas com rastreabilidade

Atualize spec.md, plan.md e tasks.md da Feature 005 para refletir o novo planejamento. Evite criar uma árvore paralela que concorra com esses arquivos como fonte de execução.

Mantenha o detalhamento original acessível em um documento de referência na mesma pasta. A lista de acompanhamento principal deve apresentar as nove features e poucas tarefas por resultado observável. Use subtarefas quando corresponderem a etapas independentes e necessárias.

Crie uma matriz que associe cada ID INT001–INT110 e UI001–UI040 a uma feature nova. Para cada ID, informe situação, entrega correspondente, dependências, evidência já existente e trabalho residual. Uma tarefa transversal pode participar de várias features, com um responsável principal pelo seu fechamento.

Regras para a consolidação:

- Aproveite tarefas concluídas e sua evidência. Reabra somente diante de regressão ou mudança de requisito demonstrada.
- Agrupe trabalho duplicado de backend, frontend e testes sob o aceite do mesmo fluxo.
- Diferencie tarefa reorganizada, implementada parcialmente, concluída e postergada por decisão de escopo.
- Mantenha pendências explícitas mesmo quando saírem da lista principal de acompanhamento.
- Vincule cada controle de tela da entrega ao contrato e ao aceite correspondente.
- Declare eventual redução de esforço apenas quando decorrer de reaproveitamento ou eliminação comprovada de duplicidade.

Ao concluir a reformulação, confira que todos os 150 IDs receberam destino. Documente uma estimativa qualitativa baseada no trabalho residual, nas dependências e na evidência disponível, evitando prazo fictício.

## 7. Aceites essenciais do fluxo operacional

Use exemplos observáveis com dados conhecidos para cada entrega.

| Fluxo | Evidência necessária |
| --- | --- |
| Contexto | Trocar ator/frente invalida respostas antigas, listas e downloads respeitam o escopo autorizado |
| Preparação | Cadastro e checklist podem ser recuperados em outra sessão e a versão publicada preserva suas regras |
| Agenda | Duas reservas do mesmo dia têm IDs distintos, disputa de horário falha e reprogramação conserva histórico |
| Execução | Respostas e bytes de foto sobrevivem à retomada, lote inválido é atômico e conflito preserva edição |
| Conclusão | Pendências são verificadas, revisão é selada e confirmada, OS usa a transição correta e o reenvio conserva resultado |
| NC | Selagem abre NC sem duplicação, correção congela ao submeter e outro usuário decide o ciclo corrente |
| Liberação | Gestor registra decisão explícita e a regra de NC alta/crítica é aplicada com histórico |
| Documento | PDF corresponde à revisão confirmada, atendimento aponta ao documento exigido e retificação preserva versões anteriores |
| Avisos | Broker indisponível preserva evento, replay conserva unicidade e cada destinatário abre a origem autorizada |
| Offline | Reinício e ACK perdido preservam conteúdo e UUIDs, conflito permite resolução explícita |
| Indicadores | Totais e fórmulas reconciliam com registros autorizados, amostra e período são identificáveis |

## 8. Preserve as decisões de negócio já aceitas

- Aplicação web responsiva para gestor e técnico. APK nativo permanece como evolução posterior.
- Perfil mvp-no-auth usa identificação operacional declaratória conforme ADR 005. A seleção de ator registra autoria sem comprovar identidade. Preserve o comportamento do perfil autenticado existente.
- Gestor também executa inspeções e verifica correções. O verificador de uma correção deve ser outra pessoa em relação ao executor daquela intervenção.
- Técnico consulta suas próprias inspeções e atribuições dentro do escopo de frente. Lista, detalhe, upload, download e documentos aplicam a regra.
- Checklist publicado é preservado. Novas publicações geram versões, com compatibilidade por categoria e permissões previstas na consolidação.
- Agenda compromete equipamento e técnico pelo intervalo. Técnico solicita cancelamento e gestor decide. O pedido conserva a reserva até a decisão.
- Transferência tem motivo e histórico e preserva a frente dos fatos passados. Reservas incompatíveis exigem tratamento explícito.
- Resposta, revisão, OS, NC, ciclo, confirmação e documento são conceitos distintos, com transições próprias.
- Conclusão da inspeção, resolução da NC e liberação do equipamento têm comandos e garantias próprios.
- PDF integra a entrega e o atendimento da programação exige o documento definido no contrato atual.
- Retificação preserva revisão, arquivos, hashes e documentos anteriores.
- Horários e períodos do produto seguem America/Recife conforme o contrato de integração.
- Notificações internas e offline web durável continuam no escopo. Push/e-mail dependem da definição e infraestrutura correspondentes.
- MTBF/MTTR e radar usam as fontes e fórmulas documentadas. Ausência de base válida deve ser representada pelo contrato.

Consulte as respostas consolidadas para identificadores de equipamento, medições, obrigatoriedade de evidências e demais particularidades. Registre uma ambiguidade real quando as fontes ainda divergirem.

## 9. Padrão de implementação

### Backend

Preserve o monólito modular Java 25. Domínio protege invariantes e transições com Java puro. Aplicação coordena casos de uso e autorização contextual por portas. Adaptadores traduzem HTTP e persistência. Configuration conecta as dependências. Contratos públicos entre módulos ficam em api.

Reutilize os casos de uso online na sincronização. Use transação local para garantias que envolvam selagem, NC, auditoria e outbox. Preserve ordem global de locks e constraints PostgreSQL. Crie migrations novas para evoluir ambientes que já aplicaram o esquema existente.

### Frontend

Siga frontend/AGENTS.md e os nomes em português adotados pelos módulos.

```text
frontend/src/modules/<área>/<funcionalidade>/
  domain/                dados, contratos e regras puras
  application/           operações do fluxo
  infrastructure/        HTTP e armazenamento
    api/                 DTOs e conversões
  presentation/
    pages/               composição da rota
    components/          regiões visuais coesas
    hooks/               estado e interação
    styles/              CSS da funcionalidade
  tests/                 comportamento das regras e da interface
```

Conecte dependências em app/composicao. Use componentes compartilhados já existentes. Preserve ordem dos imports CSS, foco, teclado, responsividade e movimento reduzido. Prefira tipos precisos e funções com intenção clara. Crie abstrações quando representarem uma responsabilidade real.

Escritas centrais confirmam sucesso após a resposta persistida. Loading, erro, retry e conflito precisam preservar o trabalho do usuário. Exemplos permanecem identificados no modo de demonstração. Uma falha da API deve chegar à interface com tratamento adequado.

### Verificação

Para mudança de comportamento, escreva o teste observável, confirme a falha de negócio esperada, implemente e execute a regressão afetada. Use PostgreSQL para constraints e concorrência. Use Kafka real ou embarcado nos cenários de mensageria. Demonstre o fluxo integrado em navegador chamando a API real.

Reutilize testes existentes quando já demonstrarem o aceite. Testes novos devem cobrir regra, risco ou regressão concreta. Erro de compilação ou ambiente precisa ser resolvido para observar o comportamento pretendido.

## 10. Ambiente e comandos

Confira versões instaladas e scripts atuais. O ambiente adotado usa Java 25, Maven Wrapper, Node 22 e os lockfiles versionados.

```powershell
# Raiz
git status --short --branch
git log -5 --oneline
.\mvnw.cmd -version
.\mvnw.cmd verify

# Teste de integração específico existente
.\mvnw.cmd '-Dit.test=SchedulingIntegrationIT' verify

# Frontend
Set-Location frontend
node --version
npm ci
npm run typecheck
npm run lint
npm run test:run
npm run build
```

Adapte seleções de teste ao pom e aos casos existentes. Leia o runbook para o E2E, perfis, serviços e bootstrap. Algumas suítes usam PostgreSQL e Kafka embarcados. Confira isso antes de exigir instalação de serviços adicionais.

Na sessão anterior havia Node 22.16.0 em target/tooling/node_modules/node/bin/node.exe. Esse caminho é uma ferramenta local descartável. Em outro ambiente, instale a versão declarada pelo projeto. Logs e ferramentas em target, dependências, capturas temporárias e bancos permanecem fora do versionamento.

## 11. Sequência de execução esperada

1. Produza o diagnóstico da seção 4 com evidências do estado atual.
2. Reformule spec/plan/tasks, mapeie todos os IDs antigos e registre marcos, dependências e aceites.
3. Escolha o primeiro fluxo incompleto que bloqueia a jornada central. Verifique primeiro a abertura pela programação, a tela de campo e o carregamento da versão real do checklist.
4. Complete uma fatia pelo ponto de entrada normal, aproveitando backend e componentes existentes.
5. Execute os checks afetados e o cenário integrado da fatia. Corrija regressões introduzidas.
6. Atualize progresso, contratos e cobertura relativos ao que mudou. Continue pela próxima dependência autorizada.
7. Ao fechar um marco, registre comportamento demonstrado, comandos executados, resultados e limitações concretas.

Faça atualizações curtas durante trabalhos longos. Peça decisão quando houver ambiguidade relevante de negócio ou alteração de escopo que dependa do usuário. Avance nas partes independentes enquanto resolve bloqueios.

## 12. Entregáveis e definição de pronto

A reformulação deve produzir um planejamento principal com nove features, marcos utilizáveis, dependências e mapeamento completo dos 150 IDs originais. Atualize as contagens a partir do checklist real e preserve as evidências já conquistadas.

Cada feature concluída deve ter seu fluxo funcionando no frontend com API e persistência real, testes relevantes, contratos coerentes e instruções suficientes para reproduzir o aceite. Uma entrega parcial deve indicar precisamente o que funciona e o trabalho residual.

O relatório final deve permitir ao usuário localizar a implementação, entender como utilizá-la, conferir as validações e saber qual marco está efetivamente entregue. O encerramento integral exige todas as capacidades aprovadas e a cobertura das superfícies correspondentes.
