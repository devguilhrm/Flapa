# Prompt mestre — arquitetura funcional do FLAPA com TDD

## 1. Missão e condição de entrega

Você é responsável por concluir a organização arquitetural do backend FLAPA como monólito modular em DDD e Clean Architecture, usando **Test Driven Development**. Execute no repositório real, preserve o comportamento contratado e entregue cada fluxo funcionando por seu ponto de entrada real.

**Não declare a tarefa concluída enquanto qualquer requisito obrigatório deste documento estiver sem implementação, consumidor integrado ou evidência de teste executado.** Um arquivo criado, um teste escrito, uma interface, um diagrama ou um build que apenas compila não constituem entrega funcional.

Faça o menor conjunto de mudanças que satisfaça todos os requisitos. Não implemente funcionalidades futuras nem abstrações sem necessidade atual. Use o código existente quando ele já atende à regra; não reescreva por preferência de estilo.

Este documento é o prompt para a execução futura. Sua edição nesta sessão não executa a reorganização. Quando sua execução for solicitada, avance até os critérios de conclusão, sem parar em diagnóstico, plano ou movimentação parcial de arquivos.

## 2. Escopo obrigatório e o que não acrescentar

Concluir:

1. Fronteiras de negócio explícitas e propriedade única de modelos e dados.
2. Separação das responsabilidades hoje concentradas em `catalog`.
3. Domínio protegendo invariantes, aplicação executando intenções e adaptadores atendendo contratos reais.
4. Comunicação entre módulos somente por contratos públicos definidos para consumidores existentes.
5. Preservação de HTTP, UUIDs, protocolo offline, bytes, hashes, histórico e documentos.
6. Segurança contextual, transações, concorrência, idempotência e recuperação de falhas dos fluxos existentes.
7. Testes de comportamento e arquitetura que comprovem o resultado.
8. Documentação suficiente para localizar responsabilidades, executar e verificar a aplicação.

Manter um executável Spring Boot, Java 25, Maven Wrapper, PostgreSQL, JDBC explícito, Flyway e Kafka para notificações. Preservar as versões instaladas, salvo incompatibilidade comprovada que impeça o escopo.

Não acrescentar microserviços, JPA/Hibernate, outro banco/build, banco por contexto, editor visual avançado, projeto Android, novas métricas de confiabilidade, push externo ou observabilidade extensa. Não adicionar Spring Modulith, bibliotecas ou projetos Maven separados se ArchUnit e a composição existente forem suficientes.

Uma falha que impeça um fluxo obrigatório, viole uma invariante abaixo ou seja introduzida pela reorganização **faz parte da tarefa e deve ser corrigida com regressão**. Não movê-la para “próximos passos” para declarar a entrega pronta. Capacidades futuras explicitamente excluídas continuam fora do escopo.

## 3. Preparação mínima

Antes da produção:

- Ler `AGENTS.md`, instruções de diretório, `docs/implementation-prompt.md`, arquitetura, mapa de domínio, contratos HTTP/offline e ADRs aplicáveis.
- Ler as especificações existentes, o `pom.xml`, CI, migrations, modelo aplicado e testes afetados. O modelo alvo expandido não representa funcionalidades já implementadas.
- Verificar branch e diff; preservar alterações do usuário. Features usam numeração sequencial `feature-NNN-nome`: consultar branches locais e remotas, reservar o próximo número livre e nunca reutilizar o número de outra feature. Esta reorganização usa `feature-002-architecture-organization`; a próxima feature deve usar 003, se ainda estiver livre. Não sobrescrever uma branch existente.
- Executar o baseline relevante e identificar falhas reais. Não reutilizar contagens de testes de uma entrega antiga como evidência nova.
- Inventariar consumidores Java, HTTP, SQL, injeção, reflexão, serialização e scripts antes de mover/remover tipos.

Criar apenas:

| Artefato | Conteúdo necessário |
|---|---|
| `specs/architecture-organization/spec.md` | Requisitos identificados, cenários observáveis e contratos preservados |
| `specs/architecture-organization/plan.md` | Contextos, proprietários, integrações, transações e sequência de mudança |
| `specs/architecture-organization/tasks.md` | Tarefas, estados e evidências RED/GREEN ou caracterização |
| `docs/context-map.md` | Vocabulário, modelos, tabelas, contratos e dependências entre contextos |

Usar ADR somente para decisão duradoura com alternativas e consequências. Reutilizar documentação existente; não criar relatórios repetidos sem consumidor.

## 4. TDD é o ciclo de trabalho, não uma etapa final

Trabalhar em incrementos pequenos. Para cada regra nova ou correção:

1. Identificar a regra e registrar um exemplo observável de sucesso ou falha.
2. Escrever primeiro o teste no nível adequado, usando um ponto de entrada existente quando possível.
3. Executar o teste e observar **RED pelo motivo esperado**. A asserção deve demonstrar o comportamento ausente ou incorreto.
4. Se houver erro de compilação ou infraestrutura, resolvê-lo e executar novamente até observar a falha de comportamento. Erro de ambiente não comprova RED.
5. Implementar o menor comportamento completo necessário, conectado ao consumidor real.
6. Executar o teste novamente e observar GREEN.
7. Refatorar nomes, responsabilidades e duplicação mantendo GREEN.
8. Executar os testes afetados, incluindo autorização, concorrência e falhas transacionais quando aplicáveis.
9. Registrar comando, teste, falha observada e resultado final; somente então concluir a tarefa correspondente.

**Não escrever toda a produção para só depois construir uma suíte que a confirme.** Não usar testes que apenas reproduzem o algoritmo, verificam getters ou observam chamadas privadas. Testar resultado, estado persistido, recusa da operação e efeitos que não podem ocorrer.

### Refatoração sem mudança de comportamento

Movimentação arquitetural não exige inventar uma nova falha de negócio:

- Executar os testes existentes antes da mudança.
- Se faltar cobertura de comportamento, adicionar caracterização e executá-la antes de refatorar.
- Se a fronteira estiver violada, escrever primeiro a regra arquitetural e observar sua falha no código atual; reorganizar até passá-la.
- Se a regra já for atendida, preservar a cobertura e mover somente o necessário.
- Após a refatoração, executar os mesmos testes e os consumidores afetados.

Não aceitar import quebrado como prova da fronteira pretendida. Não fabricar um RED alterando teste correto, comentando produção ou enfraquecendo uma asserção.

### Registro obrigatório por requisito

Usar em `tasks.md`:

| ID | Regra/fronteira | Cenário e teste | Evidência anterior | Evidência final | Estado |
|---|---|---|---|---|---|
| requisito real | comportamento exigido | classe/método reais | RED esperado ou baseline/caracterização | comando e resultado observado | pendente/em andamento/concluído/bloqueado |

Nenhuma linha obrigatória pode estar pendente, bloqueada ou sem evidência ao declarar conclusão. Quando não houver alteração de uma regra já atendida, apontar o teste executado que a comprova; não criar código novo apenas para preencher a tabela.

## 5. Bounded contexts e propriedade obrigatória

Estabelecer estas fronteiras no código e no mapa de contextos:

| Proprietário | Pacote | Modelos/dados sob sua responsabilidade |
|---|---|---|
| Acesso | `access` | Usuário, identidade, ativo, permissões, frente organizacional e associações |
| Frota | `fleet` | Equipamento, fabricante, categoria, modelo, lotação e histórico de frota |
| Checklists | `checklists` | Modelo de formulário, versão, grupo, item, regras e publicação |
| Execução | `serviceorders` | Ordem de serviço, revisão, respostas, evidências de execução, pendências, selagem e confirmação |
| Tratamento | `nonconformities` | NC, classificações de componente/defeito, responsável, ciclo, intervenção e decisão |

Preservar `scheduling`, `documents`, `synchronization`, `notifications` e `analytics` como módulos com responsabilidades próprias. Não remodelá-los sem necessidade dos contratos. `platform` concentra apenas infraestrutura/composição realmente comum.

“Inspeção” continua sendo o fluxo de ordem de serviço e revisão. Não criar outro agregado `Inspection` para representar a mesma execução. Modelo de equipamento é diferente de modelo de checklist. Categoria é propriedade de Frota; Checklists referencia sua identidade por contrato. Frente corrente de equipamento não substitui a frente histórica da ordem.

Ao final, `catalog` não pode continuar proprietário de vários negócios. As rotas `/catalog/...` permanecem compatíveis, atendidas pelos módulos responsáveis ou por uma borda de compatibilidade sem regras e sem escrita própria. Não manter fachadas temporárias como trabalho obrigatório adiado.

## 6. Estrutura mínima e dependências

Cada contexto pode conter `api`, `domain`, `application`, `adapters/in`, `adapters/out` e `configuration`. Criar só as áreas necessárias ao comportamento existente.

| Área | Deve fazer | Não pode fazer |
|---|---|---|
| `domain` | Proteger invariantes e transições com Java puro | Importar Spring, SQL/JDBC, JPA, Kafka, HTTP, PDFBox, aplicação, configuração ou DTO de controller |
| `application` | Autorizar, coordenar intenção, portas e transação explícita | Importar frameworks/adaptadores ou executar SQL |
| `api` | Expor contratos pequenos para consumidores de outros módulos | Expor domínio, repositório interno, configuração ou DTO HTTP interno |
| `adapters/in` | Traduzir HTTP, Kafka ou operação offline | Implementar a regra de negócio no lugar do núcleo |
| `adapters/out` | Implementar persistência, serialização, PDF ou integração | Decidir transições contornando o domínio ou escrever dados de outro proprietário |
| `configuration` | Conectar as implementações do módulo | Servir de atalho para consumidores acessarem internals de outros módulos |

Permitir contratos mínimos e explícitos de infraestrutura comum já justificados, como erro de negócio e transação. Não mover todos os tipos para `platform.api` para eliminar ciclos artificialmente.

Não exigir hierarquia `Entity/AggregateRoot/ValueObject`, interface `UseCase` para cada método, repositório genérico, fábrica universal, wrapper por UUID ou pasta global `model`. Não criar classe apenas porque existe tabela. Toda construção nova deve proteger regra, contrato ou fronteira com consumidor real.

Entidades, valores e políticas precisam de semântica coerente. Um record com ID não é automaticamente agregado. Entidade que precisa de igualdade por identidade não pode depender inadvertidamente da igualdade de todos os campos de um record. Coleções e arrays não podem expor mutação que contorne invariantes.

## 7. Integração entre contextos

Comunicação interna usa Java e contratos em `api`. Referências entre agregados usam IDs e os snapshots necessários. Não compartilhar agregado mutável, importar repositório alheio ou chamar controller de outro módulo.

Integrar, no mínimo:

1. Execução obtém de Frota o equipamento ativo e a frente a fixar na abertura, preservando a proteção concorrente.
2. Execução obtém de Checklists a versão publicada elegível e as regras necessárias à revisão.
3. Selagem registra/vincula NC pelo contrato público de Tratamento.
4. Documentos obtém de Execução a fonte preservada e confirmada para emissão.
5. Agenda usa contratos de Frota/Execução para reserva e atendimento.
6. Sync invoca os mesmos casos de uso online; o negócio não depende de sync.
7. Notificações usa fatos duráveis e contratos de destinatários; o negócio não chama Kafka diretamente.

Evitar ciclos, especialmente Execução → Tratamento → Execução. Passar origem validada e os dados necessários pelo contrato em vez de introduzir dependência de retorno para internals. Não criar interfaces genéricas contendo todos os CRUDs.

Inventariar também SQL: tabela → proprietário → escritores → leitores. ArchUnit não detecta escrita SQL cruzada por si só. Escritas passam pelo proprietário; FKs entre contextos podem permanecer no banco único. Leituras operacionais usam contrato público/snapshot ou contrato de leitura estável explicitamente documentado. SQL analítico transversal só permanece com finalidade, autorização e colunas documentadas; não substituir joins eficientes por chamadas por registro.

## 8. Garantias funcionais e provas obrigatórias

Cada linha abaixo deve ter testes executados. Sucesso isolado não cobre a negativa. Os testes podem ser reaproveitados quando já demonstrarem exatamente a garantia.

| ID | Deve existir e funcionar | Evidência mínima que impede conclusão se ausente |
|---|---|---|
| FRO-01 | Cadastro de fabricante/categoria/modelo e equipamento, referências consultáveis, lista e detalhe | API recupera o ativo cadastrado; usuário inativo/sem acesso é recusado; frota inválida/duplicada não deixa cadastro parcial |
| FRO-02 | Edição com versão-base e frota normalizada | Dado persiste; versão antiga conflita; duas edições concorrentes não se sobrescrevem; reenvio idêntico não duplica histórico |
| FRO-03 | Transferência autorizada na origem e no destino | Fecha/abre lotação atomicamente; sem sobreposição nem duas abertas; execução anterior mantém frente histórica |
| FRO-04 | Baixa com motivo, ator e horário; histórico recuperável | Impede novas ordens e reservas; histórico/ordens/NCs preservados; reenvio não duplica a baixa |
| CHK-01 | Publicação válida por caso de uso e domínio | Grupos/itens inválidos, códigos repetidos ou fora do limite são recusados sem publicação parcial |
| CHK-02 | Nova versão do mesmo modelo e conteúdo publicado preservado | Numeração e publicação corrente únicas; versão anterior arquivada e legível; alteração direta de conteúdo publicado é recusada |
| CHK-03 | Identidade da publicação e versão elegível para execução | Mesmo UUID/corpo recupera publicação; outro corpo conflita; execução usa versão compatível e preserva perguntas antigas |
| EXE-01 | Abertura de ordem e revisão inicial com identidade estável | Reenvio não duplica ordem/evento; frente é fixada; no máximo um rascunho por ordem |
| EXE-02 | Respostas em lote com versão e regras do checklist | Lote com item inválido/repetido/de outra versão faz rollback total; NA proibido é recusado; alteração de filhos incrementa versão |
| EXE-03 | Evidência verificada e recuperável | PNG/JPEG, tamanho/dimensões e MIME verificados no caso de uso; bytes/hash preservados; upload/replay/download autorizados e alvo único |
| EXE-04 | Pendências e selagem com classificações válidas | Pendência ou classificação inválida impede selagem; revisão, NC, vínculo, auditoria e outbox confirmam ou desfazem juntos |
| EXE-05 | Confirmação, PDF e retificação | Hash errado é recusado; PDF corresponde ao conteúdo confirmado; retificação preserva origem, revisão, evidência e PDF anteriores |
| NC-01 | Tratamento com responsável, ciclo e verificação independente | Executor não verifica a própria intervenção; ciclo antigo falha mesmo com versão atual; reprovação preserva tentativa anterior |
| SYN-01 | Operação e ACK duráveis no protocolo existente | ACK perdido permite replay sem duplicação; corpo diferente conflita; dependência pendente é recusada; falha técnica permite retry |
| SYN-02 | Autorização e rollback no sync | Dispositivo/usuário/frente revalidados; rejeição de negócio desfaz comando antes do recibo; payload/resultado persistidos não são sobrescritos |
| NOT-01 | Notificações por outbox/inbox existentes | Broker indisponível preserva evento; replay não duplica notificação; publicação/consumo não substituem a transação local |
| AGE-01 | Reserva por intervalo e atendimento por ID | Disputa sobreposta tem um vencedor; reservas distintas no mesmo dia são distinguíveis; atendimento e cancelamento preservam versão/replay |
| ANA-01 | Leituras e indicadores sem regressão | Autorização e frente histórica corretas; revisões/anexos não multiplicam contagens; razões sem denominador e confiabilidade sem base continuam explícitas |

Manter a política existente: transferência e baixa não cancelam ordens, reservas ou NCs automaticamente. Conteúdo selado não muda. Confirmação é registro vinculado ao hash; retificação cria outra revisão. Não inventar estados ou regras de produto para satisfazer uma preferência de modelagem.

Garantias ainda não cobertas precisam de teste e implementação mínima; não podem ser dispensadas porque uma tarefa antiga estava marcada como concluída. Recursos excluídos na seção 2 não se tornam obrigatórios por associação com essas linhas.

## 9. Transação, autorização e persistência

Cada escrita deve ter uma intenção explícita, autorização contextual, controle de versão/idempotência, limite de transação, resultado e erro estável. O ator vem da identidade autenticada; escopo HTTP não substitui usuário ativo ou frente autorizada. Aplicar acesso também em lista, detalhe, histórico, download, indicador e replay.

Manter transações por composição/porta/decorador, com núcleo independente de Spring. A operação salva o estado decidido pelo domínio; não descarta o resultado para decidir outra transição em SQL.

**Selagem, NC, vínculo, auditoria e outbox devem continuar atômicos no PostgreSQL.** Uma fronteira de contexto não obriga criar transação distribuída ou consistência eventual. Sync mantém a transação externa do recibo e o savepoint do comando; não trocar por uma propagação que inviabilize persistir rejeição durável.

Documentar e respeitar ordem de locks: equipamento nas operações de frota/reserva, ordem antes da revisão, NC antes do ciclo e dispositivo antes de processar recibo. Ao combinar recursos, definir ordem global coerente e testar conexões/transações independentes. Não usar sleeps para simular coordenação.

Migrations apenas quando houver mudança real de schema/invariante. Mover pacote Java não exige renomear tabelas. Não alterar migrations já aplicadas; preservar IDs, bytes, hashes, vínculos e registros legados. Não fabricar payload/ator histórico. Testar banco vazio e upgrade quando criar migration. Triggers/constraints protegem escritas concorrentes e diretas; não substituem regras do domínio.

Eventos só são entregáveis após persistência durável. Publicar por outbox na mesma transação do fato; manter inbox, identidade, ordem por agregado e offset após commit. Não basta guardar eventos numa lista do agregado ou chamar publisher dentro de `@Transactional`.

## 10. Compatibilidade obrigatória

Preservar rotas, JSON, nulabilidade, paginação, enums, erros, UUIDs e tipos de comando existentes. A URL `/catalog` pode continuar atendida após a divisão dos pacotes. DTO/projeção existe para um contrato concreto; não criar cadeias de conversão sem propósito.

Manifestos, fingerprint e protocolo offline devem continuar determinísticos. Usar vetores fixos para comprovar bytes e hashes antes/depois da mudança. Não usar `toString()` de objeto ou concatenação ambígua como identidade. Dados/documentos antigos não devem ser recalculados a partir de cadastro atual.

Os mesmos casos de uso atendem HTTP e sync. Mudança de pacote não pode invalidar recibo antigo, PDF, evento ou payload. Falhas de compatibilidade encontradas são bloqueadoras da entrega.

## 11. Testes arquiteturais obrigatórios

Escrever/ampliar as regras antes de corrigir as violações existentes, observando RED pela dependência proibida e GREEN após a reorganização:

| ID | Regra a provar |
|---|---|
| ARQ-01 | Domínio sem frameworks, SQL, aplicação, DTO HTTP ou adaptadores |
| ARQ-02 | Aplicação sem Spring/JDBC/Kafka/HTTP/PDFBox, SQL ou import de adaptadores/configuração |
| ARQ-03 | Outros módulos acessam somente `api` do proprietário; tipos internos não escapam nas assinaturas públicas |
| ARQ-04 | APIs não dependem de internals; tipos comuns mínimos são explicitamente justificados |
| ARQ-05 | Grafo de módulos sem ciclos, incluindo Frota, Checklists e capacidades de apoio |
| ARQ-06 | Todo módulo produtivo é abrangido pelas regras; pacote ausente/errado e `allowEmptyShould` não escondem falta de fiscalização |
| ARQ-07 | Um proprietário por caminho de escrita; auditoria explícita de SQL comprova ausência de escrita cruzada não autorizada |

ARQ-07 exige inventário/revisão de SQL e integração, além de testes Java. Não afirmar que ArchUnit sozinho comprova propriedade de tabela ou bounded context semântico. Verificar a eficácia das regras de dependência com casos representativos sem criar framework de testes arquiteturais próprio.

Não enfraquecer regras, desabilitar testes, aumentar lista de exceções genéricas ou mover classes para `api` apenas para obter GREEN. Uma exceção mínima indispensável precisa de responsabilidade, consumidores e justificativa explícita; não pode permitir o problema que a regra pretendia impedir.

## 12. Sequência mínima de execução

Para cada etapa, aplicar TDD/caracterização da seção 4 e preservar sistema compilável e funcional:

1. **Baseline e aceites:** executar testes atuais, cadastrar FRO/CHK/EXE/NC/SYN/NOT/AGE/ANA e ARQ na matriz e identificar lacunas reais.
2. **Fronteiras:** definir o mapa e escrever testes de arquitetura que revelem os acoplamentos existentes.
3. **Frota:** migrar modelos, casos de uso, persistência, referências e consumidores; validar todos os FRO.
4. **Checklists:** migrar publicação/consultas e ligar versão/elegibilidade à Execução; validar todos os CHK.
5. **Acesso e classificações:** colocar usuário/frente e componente/defeito nos proprietários; preservar provisão inicial de identidade e contratos.
6. **Execução e Tratamento:** trocar acessos indevidos por contratos e preservar atomicidade; validar EXE e NC.
7. **Integrações:** adaptar documentos, agenda, sync, notificações e indicadores; validar SYN, NOT, AGE e ANA.
8. **Fechamento:** remover caminhos temporários/sem uso, executar todas as regras ARQ e a suíte final, atualizar documentação e conferir cada requisito.

Não acumular toda a produção para testar ao final. Não deixar um módulo movido com endpoints quebrados. Não reimplementar funcionalidade já comprovada apenas porque mudou de pacote.

## 13. Portões de conclusão — todos obrigatórios

| Portão | Condição para aprovar | Se não atender |
|---|---|---|
| G1 — Escopo | Todos os requisitos obrigatórios estão identificados e têm teste/consumidor | Completar a matriz; não reduzir escopo silenciosamente |
| G2 — TDD | Novas regras/correções têm RED esperado e GREEN; refatorações têm baseline/caracterização e fiscalização | Executar o ciclo faltante; não inventar evidência retroativa |
| G3 — Funcionalidade | Todos os fluxos da seção 8 passam pelo HTTP/consumidor previsto | Implementar/corrigir o fluxo completo; interface ou unitário isolado não basta |
| G4 — Arquitetura | Todas as regras ARQ atendidas, propriedade de SQL clara e `catalog` sem negócios misturados | Corrigir fronteiras e migrar consumidores restantes |
| G5 — Integridade | Autorização, locks, rollback, retry, histórico e hashes demonstrados no ambiente adequado | Acrescentar regressão e corrigir a garantia |
| G6 — Verificação | Testes afetados e `verify` executados com sucesso; nenhum aceite sustentado por teste pulado | Resolver falha/infraestrutura; não declarar aprovação |
| G7 — Simplicidade | Cada construção nova tem responsabilidade e consumidor; não há caminho de escrita duplicado ou código abandonado | Remover/simplificar e executar novamente os testes afetados |
| G8 — Handoff | Código, especificações, contexto, contratos e inventário descrevem o mesmo estado | Corrigir a documentação e revisar referências |

Não permitir “concluído com pendências” quando a pendência for um requisito obrigatório. Não deixar uma etapa parcialmente integrada para o usuário terminar.

Quando um bloqueio externo real impedir prosseguir, registrar a tarefa como **não concluída**, apresentar a evidência e solicitar apenas a informação/ação necessária. Não simular resultado ou substituir teste obrigatório por mock para contornar indisponibilidade. Enquanto houver trabalho independente autorizado, executá-lo antes de encerrar por bloqueio.

## 14. Verificação final real

Confirmar comandos no build e executar com JDK 25:

```powershell
.\mvnw.cmd -version
.\mvnw.cmd '-Dtest=ArchitectureTest' test
.\mvnw.cmd verify
git diff --check
```

Testes selecionados são executados a cada ciclo; `verify` aprova o conjunto final e deve incluir testes rápidos, arquitetura e integrações conforme Surefire/Failsafe. Não é necessário repetir a mesma suíte sem mudança, falha ou dúvida nova que justifique a repetição. Em POSIX usar `./mvnw`.

Usar PostgreSQL real e Kafka da infraestrutura existente. Não trocar ferramentas só por preferência. Concorrência usa transações independentes e coordenação determinística; contratos verificam respostas e estado persistido; testes puros usam IDs previsíveis/relógio controlado. Mocks/fakes ficam nas fronteiras que o cenário exige.

Cobertura percentual é diagnóstico; não substitui os cenários obrigatórios. Nunca apresentar teste escrito mas não executado, resultado antigo, contexto que não inicializou ou teste pulado como prova de funcionamento.

## 15. Documentação, código e entrega

Código e nomes em inglês; comentários, documentação e mensagens de negócio em português. Comentar responsabilidade ou motivo relevante, sem explicar cada linha.

Atualizar somente os documentos afetados: arquitetura, context map, mapa de domínio, inventário/gerador, API/OpenAPI, offline, banco/modelo aplicado e especificações. Gerar diagramas de banco apenas se o schema mudar. Marcar o que é histórico e o que é alvo futuro; não alterar evidência antiga para aparentar nova validação.

Commits, quando solicitados, seguem o guia do repositório e separam responsabilidades com seus testes/migrations. Preservar alterações do usuário; não incluir segredos, logs ou binários temporários. Não publicar, fazer push ou reescrever histórico sem autorização correspondente.

O relatório final deve conter apenas evidência útil:

1. Contextos/proprietários finais e contratos que conectam os fluxos.
2. Alterações realizadas e relação com os requisitos identificados.
3. Resultado de **cada portão G1–G8**, com referência aos testes e comandos realmente executados.
4. Resultado final de `verify`, falhas/pulos se houver e comparação de compatibilidade.
5. Migrations/cuidados de atualização somente se foram necessários.
6. Branch/commits somente se executados, e bloqueios externos explícitos caso a tarefa não tenha sido concluída.

**Só declarar entrega concluída quando G1–G8 estiverem aprovados. A solução deve ser funcional, integrada, testada e tão simples quanto essas garantias permitirem.**
