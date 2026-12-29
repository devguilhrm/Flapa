# 02 — Entendendo domínio, DDD e arquitetura

DDD ajuda a representar o funcionamento do negócio no código. Clean Architecture organiza a direção das dependências. O monólito modular reúne as capacidades em um executável, com fronteiras internas verificáveis. O FLAPA combina essas três ideias.

Leia primeiro [Java e Spring](01-java-and-spring.md) se interfaces, records ou injeção ainda forem novos. Este guia usa equipamento, checklist e ordem de serviço como exemplos concretos.

## 1. Comece pelo problema, não pela pasta

Um técnico vai a campo, seleciona um equipamento, abre uma ordem de serviço, preenche uma revisão baseada em checklist publicado, guarda fotos e conclui o conteúdo. Problemas encontrados originam não conformidades, que passam por correção e verificação. O conteúdo confirmado permite emitir um documento preservado.

Esse funcionamento exige regras: alguém de outra frente não pode baixar uma foto; uma revisão selada não pode ser sobrescrita; quem executou a correção não pode aprová-la. São essas regras que justificam os modelos e as fronteiras.

Criar uma classe para cada tabela e colocar tudo em uma pasta `model` não demonstra DDD. A pergunta útil é: **qual operação este objeto protege e quais estados ele deve impedir?**

## 2. Vocabulário comum: linguagem ubíqua

Linguagem ubíqua significa usar os mesmos conceitos na conversa, nos contratos e no código. Não exige que todo nome tenha o mesmo idioma. Aqui, código usa inglês e a documentação explica os termos em português.

| Termo | Significado neste sistema | Representação principal |
|---|---|---|
| Equipamento | Ativo de frota com identidade, situação e lotação | `Equipment` |
| Checklist publicado | Perguntas e regras preservadas de uma versão | `ChecklistVersion` |
| Ordem de serviço | Identidade estável que organiza a execução em uma frente histórica | `ServiceOrder` |
| Revisão | Conteúdo de uma execução, associado a uma versão do checklist | `Revision` |
| Resposta | Avaliação de um item naquela revisão | `Revision.Response` e persistência da resposta |
| Evidência | Bytes verificáveis vinculados à resposta da revisão | `Evidence` |
| Anomalia/classificação | Descrição estruturada de um achado não conforme | `Revision.Finding` no comando de selagem |
| NC | Problema aberto a partir de um achado, com tratamento próprio | `Nonconformity` |
| Ciclo | Tentativa identificada de correção e sua decisão | `TreatmentCycle` |
| Confirmação | Concordância de um ator com o hash selado | Regra de `Revision.confirm` e registro de confirmação |
| Retificação | Nova revisão com origem e motivo, preservando a anterior | Caso de uso `RevisionService.rectify` |

Inspeção é o fluxo de execução com ordem e revisão. Criar também um agregado `Inspection` para o mesmo fato duplicaria conceitos. Da mesma forma, NC não significa automaticamente falha operacional: MTBF/MTTR exigem dados e definições que não podem ser deduzidos de qualquer resposta não conforme.

## 3. Bounded context: onde um modelo tem significado

Um contexto delimitado define um modelo, um vocabulário e quem tem autoridade para mudar seus dados. Não depende de ter servidor, banco ou repositório Git separado.

No contexto de Frota, equipamento inclui frente corrente e regras de transferência. Em Execução, uma ordem precisa do ID do equipamento e da frente **no momento da abertura**. A mesma referência participa dos dois contextos com finalidades diferentes. Transferir o equipamento depois não deve reescrever a frente da ordem antiga.

O [mapa de contextos](../context-map.md) formaliza os limites:

| Contexto de negócio | O que possui | Como os outros o consultam ou acionam |
|---|---|---|
| `access` | Identidade local, frentes e vínculos | `AccessPolicy` |
| `fleet` | Equipamento, lotação e referências da frota | `EquipmentAccess` |
| `checklists` | Definição, grupos, itens e publicação | `ChecklistDefinition` |
| `serviceorders` | Ordem, revisão, respostas, fotos, selagem e concordância | `DocumentSource`, `OrderScheduling`, `OrderOperationExecutor` |
| `nonconformities` | Classificações, NC, ciclos e decisão | `NonconformityRegistration`, `TreatmentCommands` |

Agenda, Documentos, Sincronização, Notificações e Indicadores são módulos de apoio. `platform` reúne contratos técnicos comuns; não é o domínio inteiro em uma pasta compartilhada.

Um módulo de código materializa uma fronteira, mas criar uma pasta para cada substantivo não prova um bounded context. O limite precisa aparecer nas responsabilidades, nos contratos, na propriedade de escrita e nos testes. A decisão adotada está no [ADR 002](../adr/002-business-context-boundaries.md).

As URLs `/api/v1/catalog/...` continuam existindo por compatibilidade. Não há módulo de negócio global `catalog`: o controller de cada proprietário atende sua parte do contrato.

## 4. Entidade, objeto de valor e agregado

### Entidade: continuidade de identidade

Uma entidade continua sendo a mesma coisa mesmo quando alguns atributos mudam. O equipamento mantém seu UUID ao mudar de frente. A ordem mantém sua identidade ao receber novas revisões.

O conceito de identidade não obriga uma classe-base genérica `Entity`. O FLAPA usa tipos concretos. Em particular, `Equipment` é um record cujo `equals` compara todos os componentes; ele também é usado para comparar estado em reenvios. Não presuma que seu `equals` compare apenas ID por ser uma entidade conceitual.

### Objeto de valor: significado pelo conteúdo

Um objeto de valor representa um conteúdo relevante sem exigir uma identidade independente. Nem todo objeto de valor precisa de uma superclasse. Uma representação de conteúdo e hash, como [CanonicalManifest](../../src/main/java/com/asagitech/management/platform/api/CanonicalManifest.java), oferece operações sobre um valor preservado e uma serialização determinística.

UUID isolado é um tipo de valor da biblioteca Java. Criar `EquipmentId`, `RevisionId` e dezenas de wrappers só se justifica se houver benefício concreto de semântica, validação ou prevenção de erros. O projeto não exige essa proliferação.

### Agregado: limite de consistência

Um agregado agrupa estado e regras que precisam permanecer coerentes durante suas operações. A raiz controla a entrada das alterações. Isso não significa carregar equipamento, todas as ordens, todas as fotos e todas as NCs em uma árvore gigante.

Em checklist, publicar exige verificar a versão inteira: grupos, itens e códigos não podem entrar em conflito. Em revisão, alterar respostas exige confirmar versão, estado editável e pertencimento do item. Em tratamento, a decisão precisa corresponder ao ciclo corrente.

O agregado é um modelo de consistência; não é uma obrigação de ter uma classe abstrata `AggregateRoot`. O FLAPA não adiciona herança apenas para repetir o desenho de um artigo.

## 5. Invariantes: condições que devem permanecer verdadeiras

Uma invariante é uma regra que precisa continuar válida antes e depois de uma operação aceita.

| Regra | Onde é protegida | Por que precisa dessa proteção |
|---|---|---|
| Equipamento baixado não pode ser editado/transferido | `Equipment.requireActive`, chamado pelas operações | Impede transição inválida em qualquer consumidor do modelo |
| Versão antiga não pode sobrescrever estado novo | Guardas de domínio, locks e escrita versionada | Clientes e processos podem concorrer |
| Transferência exige acesso nas duas frentes | `EquipmentService` + `AccessPolicy` | Depende do ator e do contexto da intenção |
| Checklist publicado não recebe novos grupos | `ChecklistVersion` + proteções SQL | Preserva perguntas usadas por revisões anteriores |
| Um rascunho por ordem | Persistência transacional e índice único parcial | Duas transações podem tentar criar ao mesmo tempo |
| Resposta deve usar item do checklist da revisão | `Revision.validateAnswers` + trigger relacional | Evita cruzamento de versões, inclusive por escrita SQL direta |
| Revisão selada é imutável | Domínio e triggers | Documento e confirmação dependem daquele conteúdo |
| Verificador é diferente do executor | Modelos de tratamento, caso de uso e banco | Preserva a independência da decisão |

Uma regra não precisa morar inteira em uma entidade. Autorização depende de quem está agindo; unicidade concorrente depende do banco; uma restrição estrutural pode ser local ao domínio. As camadas colaboram sem transformar o controller em dono do negócio.

Testes puros demonstram regras de objeto. Eles não comprovam que um índice, trigger ou rollback funciona no PostgreSQL. Para isso existem testes de integração com esse motor.

## 6. Comando, consulta e evento

Um **comando** expressa intenção: transferir equipamento, selar revisão ou aprovar um ciclo. Pode ser rejeitado. O nome costuma usar um verbo.

Uma **consulta** lê uma visão: listar equipamentos autorizados, recuperar conteúdo da revisão ou calcular indicadores. Pode devolver projeções sem montar agregados completos. Separar comandos e consultas não exige dois bancos nem um framework CQRS.

Um **evento** registra um fato ocorrido, como `ServiceOrderOpened`. Não é uma ordem para o consumidor executar outra vez o comando original.

O [EventOutbox](../../src/main/java/com/asagitech/management/platform/api/EventOutbox.java) permite persistir o evento na mesma transação do fato. Mais tarde, o publicador o envia ao Kafka. As operações entre módulos continuam sendo chamadas Java; Kafka é usado para notificações assíncronas.

## 7. Camadas: responsabilidades e direção das dependências

```mermaid
flowchart LR
  H[Controller HTTP] --> A[Aplicação / caso de uso]
  A --> D[Domínio Java]
  A --> P[Porta de persistência]
  J[Adaptador JDBC] -. implementa .-> P
  J --> DB[(PostgreSQL)]
  C[Configuração Spring] --> A
  C --> J
```

As setas indicam dependências ou conexão. Em execução, o serviço chama a implementação JDBC através da porta. No código-fonte, a interface que o serviço conhece não importa a classe JDBC. Essa diferença é a inversão de dependência.

| Pasta | Pergunta que responde | Exemplo |
|---|---|---|
| `domain` | Quais estados e transições são válidos? | `Equipment`, `Revision`, `ChecklistVersion` |
| `application` | Como executar esta intenção com autorização e consistência? | `EquipmentService`, `CompletionService` |
| `api` | O que outro módulo pode consumir? | `EquipmentAccess`, `DocumentSource` |
| `adapters/in/http` | Como o cliente envia a intenção por HTTP? | `EquipmentController` |
| `adapters/in/operations` | Como o envelope offline vira chamada de caso de uso? | `OrderOperationAdapter` |
| `adapters/out/persistence` | Como ler e gravar os dados com SQL? | `JdbcEquipmentRepository` |
| `adapters/out/pdf` | Como renderizar um PDF? | `PdfReportRenderer` |
| `configuration` | Como montar esses objetos no ambiente Spring? | `FleetConfiguration` |

Não crie todas essas pastas em cada módulo por simetria. Existem apenas onde há responsabilidade real. `platform/http` é a localização atual dos adaptadores HTTP técnicos; não mova código só para uniformizar o desenho.

## 8. O que o caso de uso faz

O caso de uso recebe uma intenção, identifica o ator, carrega o estado necessário, verifica acesso, aplica operações do domínio, persiste e registra os efeitos obrigatórios.

Em [EquipmentService.transfer](../../src/main/java/com/asagitech/management/fleet/application/EquipmentService.java):

1. `transactions.execute` delimita a transação.
2. `authorized(..., true)` encontra e bloqueia o equipamento e verifica a frente atual.
3. `access.requireWorkFront` valida o acesso à frente de destino.
4. O ramo de replay reconhece uma transferência já persistida conforme o contrato.
5. `requireVersion` recusa uma alteração baseada em versão antiga.
6. `before.transfer(front)` produz o estado válido seguinte.
7. `repository.save` grava estado e histórico com ator e `clock.instant()`.

O domínio não conhece JWT, conexão SQL ou Spring. O serviço não precisa saber como se chama a tabela de lotação. O adaptador não decide sozinho que um usuário está autorizado só porque um ID existe no banco.

O projeto agrupa intenções relacionadas em serviços como `OrderService` e `RevisionService`. Não exige um arquivo `UseCase` por método. O importante é que as operações sejam explícitas e a classe tenha responsabilidade coesa.

## 9. `api` do módulo é diferente de API HTTP

[EquipmentAccess](../../src/main/java/com/asagitech/management/fleet/api/EquipmentAccess.java) é um contrato Java público de Frota. Execução e Agenda usam seus snapshots e locks operacionais. Ele não oferece a entidade interna `Equipment` para outro módulo modificar.

Já `EquipmentController` expõe HTTP para navegador/APK. Ele pertence ao adaptador de entrada e pode consumir tipos internos do próprio módulo.

Uma porta usada somente dentro de Frota, como `EquipmentRepository`, fica em `application`. Movê-la para `api` sugeriria uma permissão de consumo externo que não existe. Uma classe ser `public` em Java não torna seu pacote uma fronteira autorizada pela arquitetura.

O [ArchitectureTest](../../src/test/java/com/asagitech/management/ArchitectureTest.java) fiscaliza essa regra: outros módulos acessam apenas contratos em `api`, e as APIs não expõem tipos de domínio, aplicação ou adaptadores.

## 10. Persistência, modelo de domínio e DTO não são sinônimos

O banco modela relações, chaves e integridade. O domínio modela significado e comportamento. O DTO modela os dados de entrada/saída de uma fronteira. Essas formas podem ter campos parecidos sem serem a mesma responsabilidade.

Exemplo: `EquipmentController.Transfer` contém apenas versão-base e frente de destino. Não é o equipamento inteiro. `EquipmentRepository.Allocation` descreve uma lotação consultada; não é um comando para transferir. `OrderDetails` é uma projeção usada pela aplicação e possui conversão `toDomain` para executar transições sobre `ServiceOrder`.

Os adaptadores JDBC podem mapear diretamente linhas para domínio ou projeções. Não é necessário inventar um segundo conjunto de classes com sufixo `JdbcEntity` só para copiar todos os campos.

Cadastros simples, como fabricante e tipo de defeito, usam comandos, consultas e constraints. Não têm um agregado comportamental artificial. Quando surgir uma regra própria que justifique um modelo, ela deve vir acompanhada de consumidor e teste.

## 11. Banco único com propriedade por módulo

Compartilhar PostgreSQL permite transações locais entre proprietários, mas não autoriza qualquer módulo a escrever qualquer tabela.

Na selagem, Execução chama [NonconformityRegistration](../../src/main/java/com/asagitech/management/nonconformities/api/NonconformityRegistration.java). O proprietário de Tratamento abre ou vincula a NC. Revisão, NC, histórico e outbox participam da mesma transação; uma falha desfaz o conjunto.

Algumas consultas usam joins entre módulos por eficiência e consistência. São exceções deliberadas de leitura, listadas no [context-map](../context-map.md). Indicadores, por exemplo, agregam fatos de ordens, revisões, agenda e NCs. Isso não dá ao módulo de indicadores direito de alterá-los.

ArchUnit verifica dependências Java. Ele não interpreta automaticamente o significado de todo SQL. A propriedade das tabelas também exige revisão das escritas e testes de integração.

## 12. Histórico e imutabilidade são parte do produto

Uma frente histórica responde onde a ordem foi executada, mesmo que a lotação atual seja outra. Um checklist publicado preserva as perguntas respondidas. Uma revisão selada preserva o conteúdo confirmado. Uma retificação acrescenta uma nova versão do fato sem apagar a anterior.

Há hashes com finalidades diferentes:

- Fingerprint de publicação identifica o conteúdo do comando de checklist para replay.
- Hash da evidência verifica os bytes do arquivo.
- Hash do manifesto identifica o conteúdo selado.
- Hash do PDF verifica os bytes do documento gerado.
- Hash da operação offline verifica a identidade do envelope recebido.

Não são intercambiáveis. SHA-256 também não representa por si só uma assinatura com certificado digital. A confirmação implementada vincula ator, intenção e hash da revisão.

## 13. Por que esta estrutura pode ajudar o MVP

Ela concentra regras que já existem e permite testá-las sem infraestrutura. A transferência tem um lugar para a regra, um para a autorização e um para a escrita. Uma revisão nova não exige reescrever todas as perguntas históricas.

O benefício depende de proporcionalidade. Para um cadastro simples, uma sequência controller → contrato de comando/consulta → JDBC pode ser suficiente. Para revisão, concorrência, selagem e retificação, espalhar regras entre controllers e SQL aumenta o risco de comportamento diferente entre uso online e sincronização.

O projeto evita repositório genérico, interfaces espelhadas sem consumidor, microserviços, herança obrigatória de entidades e agregados para toda tabela. A decisão de manter JDBC e domínio explícito está no [ADR 001](../adr/001-explicit-domain-models.md).

## 14. Como escolher o arquivo de uma mudança

| Se a mudança for… | Comece por… | Demonstração necessária |
|---|---|---|
| Recusar uma transição de estado | Modelo em `domain` | Teste puro da regra e cenário pelo consumidor |
| Autorizar uma frente adicional | Caso de uso e `AccessPolicy` | Teste de acesso permitido e negado |
| Alterar JSON, rota ou status HTTP | Controller e tratamento de erro | Teste de contrato |
| Impedir duplicidade concorrente | Caso de uso, adaptador e nova migration se necessária | PostgreSQL com transações independentes |
| Reconhecer reenvio | Contrato, caso de uso e persistência da identidade | Mesmo corpo repete resultado; outro corpo conflita |
| Mudar o cálculo de um indicador | Consulta analítica e fórmula documentada | Dataset com origem detalhável e denominador zero |
| Incluir um colaborador Spring | `configuration` e adaptador | Inicialização e comportamento afetado |

Antes de criar uma classe, identifique a regra, seu consumidor e sua responsabilidade. Antes de editar uma migration, verifique se ela já foi aplicada: alterações compartilhadas evoluem por uma migration nova.

## 15. TDD na prática desta arquitetura

Para uma regra nova, descreva um exemplo observável, escreva o teste e execute-o. A falha deve demonstrar o comportamento ausente. Implemente o menor fluxo completo, execute novamente e refatore. Depois acrescente os cenários relevantes de autorização, concorrência, reenvio e rollback.

Para uma refatoração sem mudança de comportamento, execute a cobertura existente e acrescente caracterização quando houver lacuna. Não atribua uma falha de negócio a um erro de compilação, dependência ou ambiente.

Teste no nível que pode demonstrar a promessa: domínio puro para transição, aplicação para coordenação, HTTP para contrato, PostgreSQL para locks/constraints e Kafka para consumo/replay. Nenhum desses níveis substitui todos os outros.

## 16. Exercícios de entendimento

1. Explique por que `fleet` pode mudar a frente corrente sem alterar uma ordem antiga.
2. Localize `EquipmentRepository` e `EquipmentAccess`. Qual é porta interna e qual é contrato entre módulos?
3. Leia `ChecklistVersion.addGroup` e `publish`. Qual proteção impede alterar a versão publicada em memória? Qual teste/banco complementa essa proteção?
4. Desenhe o fluxo da selagem e indique onde uma falha precisa provocar rollback total.
5. Proponha uma regra pequena de equipamento e diga onde ficariam teste puro, autorização e persistência. Não crie uma camada extra sem justificar o consumidor.

Continue no [guia 03 — mapa da codebase](03-codebase-map.md) para localizar os arquivos de cada fase do sistema.

## 17. Como sair do diagrama e chegar ao código

O diagrama mostra que equipamento possui lotações, mas não diz que o frontend deve enviar uma lista livre de lotações em toda atualização. A operação pública é uma intenção: transferir. O fluxo calcula como encerrar/abrir intervalos e preserva as linhas anteriores.

Abra a [coleção das 36 entidades aplicadas](../database/entities/README.md). Cada página liga colunas, relações, arquivos, regras, migrations e testes. Use a tabela para localizar o fato e o caso de uso para compreender por que ele muda.

| Pergunta | Exemplo | Arquivo a procurar |
|---|---|---|
| Qual estado mudou? | Equipamento foi baixado | Equipment |
| Quem podia executar? | Usuário com acesso à frente | EquipmentService e AccessPolicy |
| Como foi salvo? | UPDATE do equipamento + histórico | JdbcEquipmentRepository |
| O que impede disputa inválida? | Versão e lock do equipamento | Domínio, serviço e adaptador |
| O banco recusa atalho? | Frota duplicada e lotação sobreposta | V7/V11 |
| Como demonstrar? | Duas edições não sobrescrevem | Teste de concorrência em ServiceOrderApiIT |

Nenhuma célula resolve todas as outras perguntas. Essa é a razão prática para segregar responsabilidades.

## 18. Um objeto pode aparecer em formas diferentes

Siga um equipamento por quatro representações:

1. `EquipmentController.Edit`: dados da intenção, como versão-base, modelo e frota proposta.
2. `Equipment`: estado e comportamento que permitem ou recusam a mudança.
3. Linha em `equipamento` mais a lotação aberta: forma persistida para reconstruir esse estado.
4. `EquipmentAccess.Snapshot`: contexto escalar para outro módulo usar sem editar o agregado.

Esses tipos não são duplicações inúteis apenas porque compartilham UUIDs. Têm consumidores e responsabilidades diferentes. Por outro lado, copiar todas as colunas para uma classe intermediária sem nova função seria uma abstração a justificar.

O mesmo vale para checklist: `ChecklistPublication.ChecklistItem` é entrada da publicação; `ChecklistVersion.Item` participa da validação; a linha em `item_checklist` preserva o formulário; um Item de resposta HTTP entrega as perguntas à tela. O código pode converter essas representações sem permitir que uma delas atravesse todas as fronteiras.

## 19. Por que algumas tabelas não viram entidades de domínio

| Tabela/conjunto | Por que existe | Como o código a trata |
|---|---|---|
| fabricante | Referência de modelo físico | Comando simples + FK/unicidade |
| usuario_frente | Associação de autorização | Consulta e concessão, chave composta |
| grupo_checklist | Parte do formulário versionado | Conteúdo subordinado à publicação |
| evidencia_resposta | Bytes e vínculo de execução | Caso de uso de evidência coordenado com revisão |
| historico_equipamento | Trilha preservada | Escrita junto da transição da máquina |
| evento_processado | Deduplicação de consumidor | Inserção transacional na inbox |
| causa_amostra_radar | Distribuição das falhas declaradas | Filho da amostra e entrada do Pareto |

“Não tem uma classe com o mesmo nome da tabela” não é, sozinho, defeito de modelagem. Procure a regra e seu consumidor. “Tem um record com ID” também não prova que existe um agregado.

## 20. Ler uma interface sem atribuir comportamento imaginário

Em `RadarStore`, a aplicação declara que precisa de `find`, `insert` e `list`. Isso não especifica JDBC, nome de coluna ou isolamento transacional. `JdbcRadarStore` concretiza essas escolhas.

Em `AccessAdministration`, os métodos descrevem criar usuário, criar frente e conceder vínculo. A interface não emite JWT, não garante por si só usuário ativo em qualquer fluxo e não implementa uma revogação que não existe no contrato.

Em `AccessDirectory`, o retorno interno pode ser mapa; `AccessQueryController` converte em DTO HTTP tipado. Uma leitura correta precisa atravessar a borda antes de concluir que o OpenAPI só oferece um objeto genérico.

Para cada método da interface, pergunte quem chama, quem implementa, quais exceções podem aparecer e quem estabelece a transação. Use a IDE em “Find Usages” e “Go to Implementation”.

## 21. Ler um serviço em cinco passagens

Ao estudar `RadarService.record`:

1. **Dependências:** store, access, fleet, tx e clock são colaboradores injetados. Nenhum deles é criado com conexão SQL dentro do método.
2. **Contexto:** ator autenticado e equipamento precisam ser encontrados e autorizados.
3. **Replay:** uma amostra já existente deve ter o mesmo conteúdo; frente histórica continua sendo verificada.
4. **Mudança:** nova amostra captura contexto e é inserida pelo proprietário.
5. **Falha:** exceção antes do commit não deve deixar apenas parte da amostra/causas persistida.

Ao estudar `RadarService.calculate`, a intenção é outra: autorizar, delimitar janela, consultar fatos, agrupar e calcular. Não há comando para aprovar NC escondido dentro do cálculo de Pareto.

O [guia 05](05-reading-radar-files.md) acompanha as estruturas usadas nessas operações.

## 22. Fluxo de execução versus dependência no código

```text
Execução:
serviço -> objeto que implementa a porta -> PostgreSQL

Dependências de código:
serviço -> interface da porta
adaptador JDBC -> interface da porta
configuração -> serviço e implementações concretas
```

A chamada chega ao banco, mas a aplicação não precisa importar a implementação. Essa distinção é mais útil que memorizar um desenho de círculos.

O domínio também pode ser usado em testes sem Spring. Isso não significa que toda regra possa ser comprovada sem PostgreSQL. Um índice parcial ou uma constraint diferida depende do motor real.

## 23. Quatro identidades que não devem ser confundidas

| Identidade | O que mantém estável | Exemplo de erro |
|---|---|---|
| ordem | Trabalho sobre o equipamento | Criar outra ordem só porque houve retificação |
| revisão | Conteúdo executado específico | Editar uma revisão selada para corrigir o PDF |
| NC | Problema tratado ao longo das tentativas | Duplicar NC ao vincular nova revisão |
| ciclo | Tentativa de correção | Aprovar tentativa antiga usando só a versão atual da NC |

Também há versão de estado, número sequencial, versão de esquema do evento e versão da fórmula. O fato de todos serem números/strings não os torna intercambiáveis.

## 24. Onde a arquitetura reconhece compromissos

O banco é único: alguns JOINs atravessam tabelas de módulos distintos. O projeto documenta essas leituras em vez de fingir isolamento de microserviços. A regra de propriedade de escrita continua valendo.

Os bytes ficam em PostgreSQL: isso facilita atomicidade de evidência e documento, mas afeta volume e backup. O radar usa totais mensais declarados: a origem é consultável, mas o código não prova que as horas ocorreram fisicamente. O modelo não substitui conferência operacional.

Há mapas internos e mapeamentos manuais: é o custo da escolha de JDBC/projeções. A borda HTTP tipada e os testes de contrato reduzem o risco de expor uma estrutura acidental como API.

Essas escolhas são discutíveis e evolutivas. Para propor mudança, identifique o problema observável, consumidores afetados e evidência necessária; não reescreva toda a arquitetura por preferência estética.

## 25. Exercícios com arquivos e tabelas

1. Em [usuario_frente](../database/entities/user-work-front.md), mostre por que o vínculo tem chave composta e não uma classe `UserFrontAggregate`.
2. Em [versao_checklist](../database/entities/checklist-version.md), siga a diferença entre publicar e consultar. Qual consumidor interno ainda precisa de regras de versão arquivada?
3. Em [nao_conformidade_revisao](../database/entities/nonconformity-revision-link.md), explique por que a resposta de origem não é trocada por uma retificação.
4. Em [evento_saida](../database/entities/outbox-event.md), encontre quem cria conteúdo e quem apenas marca tentativa/publicação.
5. Em [amostra_radar](../database/entities/radar-sample.md), explique por que uma segunda linha do mesmo mês não é uma correção aceitável.
6. No [mapa Java](../database/entities/source-map.md), escolha uma porta e mostre sua implementação e um consumidor real.

Para aprofundar os arquivos abertos na IDE, siga [04 — checklist](04-reading-checklist-files.md) e [05 — radar](05-reading-radar-files.md). Esta ampliação não altera produção nem representa execução nova da suíte.
