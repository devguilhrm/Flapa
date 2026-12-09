# Guia mestre — entender e apresentar o backend do Saga-senai

**Material de estudo da equipe e roteiro para a apresentação de sexta-feira, 11 de dezembro de 2026.**

Base técnica consultada: repositório FLAPA, estado versionado até `f5fac11`, em 9 de dezembro de 2026. O contexto de projeto solicitado por uma empresa e desenvolvido pela equipe foi informado pelo responsável. Nome da empresa, nomes dos integrantes, divisão efetiva das atividades e critérios contratuais de aceite devem ser preenchidos pela equipe; este documento não inventa esses dados.

Este guia explica o produto, percorre código real e propõe uma forma de apresentá-lo. Os exemplos de fala e prompts são modelos didáticos, salvo quando identificados como decisões observadas nesta sessão. Não são uma transcrição integral do desenvolvimento.

## Sumário

1. [Como estudar](#1-como-estudar)
2. [Problema e contexto](#2-problema-e-contexto)
3. [Vocabulário](#3-vocabulário-que-todos-precisam-dominar)
4. [Fluxo completo](#4-fluxo-completo-do-produto)
5. [Tecnologias e execução](#5-tecnologias-e-execução)
6. [Arquitetura](#6-arquitetura-explicada-pelo-código)
7. [Responsabilidades](#7-quem-é-dono-de-cada-regra)
8. [Leitura de código](#8-como-ler-java-e-seguir-uma-requisição)
9. [Algoritmos operacionais](#9-algoritmos-operacionais)
10. [Radar](#10-radar-de-métricas-fórmulas-e-interpretação)
11. [Banco e concorrência](#11-banco-transações-e-concorrência)
12. [Segurança e frontend](#12-segurança-e-contratos-com-o-frontend)
13. [Testes e qualidade](#13-testes-e-qualidade-de-código)
14. [IA, harness e prompts](#14-ia-harness-e-prompts-como-explicar-o-processo)
15. [Demonstração](#15-roteiro-de-demonstração)
16. [Apresentação e preparação](#16-roteiro-de-apresentação-e-preparação-da-equipe)
17. [Perguntas da banca](#17-perguntas-para-ensaio)
18. [Limites e próximos passos](#18-limites-que-precisam-ser-ditos-com-clareza)
19. [Referências](#19-referências-e-trilhas-de-leitura)

## 1. Como estudar

O objetivo é conseguir explicar uma decisão, apontar a implementação e mostrar uma evidência. Decorar nomes como DDD ou Clean Architecture sem acompanhar uma execução não prepara ninguém para perguntas sobre o código.

Faça três passagens:

| Passagem | Foco | Resultado esperado |
|---|---|---|
| Produto | Seções 2–4 | Narrar o trabalho de um técnico e de um supervisor |
| Implementação | Seções 5–13, com a IDE aberta | Seguir entrada, regra, persistência e resposta |
| Defesa da entrega | Seções 14–18 | Explicar decisões, IA, testes e limites sem exageros |

Para cada operação, responda: quem pode executá-la? Que estado ela recebe? Qual regra pode recusá-la? O que será persistido? O que acontece se a conexão cair ou duas pessoas tentarem ao mesmo tempo?

Comece por `RadarMetricsTest`, que permite entender matemática sem Spring. Depois siga uma consulta de ordens. Só então avance para selagem, sincronização e Kafka, que combinam mais garantias.

## 2. Problema e contexto

O Saga-senai precisa apoiar trabalho de inspeção e manutenção de equipamentos. O frontend oferece a interação. O backend FLAPA centraliza autorização, regras, persistência, documentos, notificações e cálculos.

Um formulário preenchido sozinho não resolve o problema empresarial: é necessário saber quem respondeu, a qual equipamento e frente os dados pertencem, qual versão do checklist foi usada, se há foto obrigatória, se a correção foi verificada e se o PDF corresponde ao conteúdo confirmado.

O projeto responde a essas necessidades com um fluxo rastreável. O estado atual contém um servidor executável; não contém o aplicativo Android completo nem demonstra, por si, a integração ponta a ponta de todas as telas do Saga-senai.

Uma abertura possível para a apresentação:

> “Nosso backend organiza a execução das ordens de serviço, preserva evidências e revisões, controla a correção dos problemas e disponibiliza indicadores com uma origem consultável. A equipe pode apresentar, para cada etapa, a regra no código e o teste que demonstra o comportamento.”

Evite prometer redução percentual de falhas, economia financeira ou volume de produção sem medição real. O valor demonstrável nesta entrega é o comportamento implementado.

## 3. Vocabulário que todos precisam dominar

| Conceito | Significado no projeto |
|---|---|
| Frente de trabalho | Escopo organizacional que participa da autorização |
| Equipamento | Identidade estável da máquina; número de frota é um atributo |
| Lotação | Intervalo de vínculo do equipamento à frente |
| Modelo de checklist | Identidade do formulário que pode ter versões |
| Versão publicada | Perguntas e regras preservadas para execução |
| Ordem de serviço | Identidade estável do trabalho executado no equipamento |
| Revisão | Conteúdo executado da ordem; pode estar em rascunho ou selado |
| Resposta | Condição e observação relativas a um item |
| Evidência | Arquivo validado e vinculado ao alvo autorizado |
| Anomalia/classificação | Descrição do problema usada para materializar a NC na selagem |
| Não conformidade, NC | Problema que segue atribuição, intervenção e verificação |
| Ciclo de tratamento | Tentativa identificada de corrigir a NC |
| Selagem | Congelamento do conteúdo em um manifesto determinístico |
| Confirmação | Concordância autenticada com o hash e intenção explícita |
| Retificação | Nova revisão que preserva a anterior |
| Falha operacional | Conceito distinto de resposta NC; não se deve presumir equivalência |
| Amostra do radar | Totais mensais declarados, com referência de origem |
| ACK/recibo | Resultado central persistido de uma operação sincronizada |

Uma resposta NC pode originar mais de uma classificação. Uma revisão não é outra ordem. Reprovar uma correção não apaga a tentativa anterior. Transferir um equipamento não reescreve a frente histórica de uma ordem já aberta.

## 4. Fluxo completo do produto

```mermaid
flowchart TD
  A[Identidade e acesso por frente] --> B[Equipamento e checklist publicado]
  B --> C[Abrir ordem e revisão]
  C --> D[Salvar respostas e imagens]
  D --> E[Consultar e resolver pendências]
  E --> F[Selar revisão e materializar NCs]
  F --> G[Confirmar hash e emitir PDF]
  F --> H[Atribuir NC e submeter intervenção]
  H --> I[Outro usuário verifica o ciclo]
  I --> J{Aprovado?}
  J -->|Sim| K[NC concluída]
  J -->|Não| H
  G --> L[Retificar quando necessário]
```

Exemplo didático: um técnico da frente Norte abre uma ordem para a máquina FL-001. O checklist publicado pergunta sobre freios. Ele registra uma não conformidade, descreve um vazamento e envia uma imagem. O servidor rejeita a selagem se faltar a evidência obrigatória ou a classificação. Depois de selar e confirmar, o PDF usa o conteúdo preservado. Um supervisor atribui a NC; o executor submete a correção; outra pessoa decide sobre o ciclo corrente.

Em paralelo, eventos persistidos alimentam notificações via Kafka. O recebimento offline reutiliza os mesmos casos de uso. O radar possui uma coleta mensal própria: suas horas e falhas resolvidas não são extraídas automaticamente desse exemplo de NC.

Estados importantes:

```text
Ordem:    OPEN -> CANCELLED
Revisão:  DRAFT -> SEALED
NC:       OPEN -> ASSIGNED -> AWAITING_REVIEW -> COMPLETED
                                |
                                +-- reprovação -> IN_PROGRESS -> nova submissão
Agenda:   RESERVED -> FULFILLED ou CANCELLED
```

Uma ordem executada é reconhecida pela revisão selada; o enum da ordem não possui um estado adicional chamado COMPLETED. O vocabulário da NC inclui CANCELLED, mas não há comando público dessa transição na entrega atual.

## 5. Tecnologias e execução

As versões abaixo são as declaradas no [pom.xml](../pom.xml), não uma recomendação genérica de versões mais recentes.

| Tecnologia | Papel neste backend |
|---|---|
| Java 25 | Linguagem e alvo de compilação/execução |
| Spring Boot 4.2.0 | Inicialização e configuração do servidor |
| Spring MVC | HTTP, JSON, validação e upload multipart |
| Spring Security Resource Server | Verificação de JWT e escopos |
| JDBC/JdbcClient | SQL explícito e mapeamento de resultados |
| PostgreSQL | Persistência, constraints, locks e transações |
| Flyway | Evolução versionada do esquema |
| Kafka | Transporte assíncrono das notificações |
| PDFBox | Renderização do PDF preservado |
| springdoc-openapi | Contrato OpenAPI e Swagger UI |
| JUnit, ArchUnit, PostgreSQL temporário e Kafka embarcado | Evidências automatizadas de comportamento e arquitetura |
| Maven Wrapper | Execução do build com distribuição de Maven fixada |

Não há JPA/Hibernate como mecanismo de persistência atual. A escolha de JDBC torna o SQL visível e permite trabalhar diretamente com os locks e savepoints usados pelo sistema. A contrapartida é manter os mapeamentos e consultas explicitamente.

O `pom.xml` lista dependências; o Spring resolve objetos por configuração e injeção. O banco não é conectado pelo navegador. O frontend chama HTTP e envia Bearer tokens; segredos do PostgreSQL ficam no ambiente do servidor.

### 5.1 Comandos para estudar

Na raiz, com JDK 25 selecionado:

```powershell
.\mvnw.cmd -version
.\mvnw.cmd '-Dtest=RadarMetricsTest' test
.\mvnw.cmd '-Dtest=ArchitectureTest' test
.\mvnw.cmd '-Dit.test=ServiceOrderApiIT' verify
.\mvnw.cmd verify
```

Surefire executa os `*Test`; Failsafe inclui os `*IT` no ciclo `verify`. O parâmetro `-o`, usado nas últimas verificações, significa offline do Maven: usa o cache local. Não é um teste do modo offline do aplicativo.

O perfil `base` permite demonstrar inicialização e health, mas bloqueia negócio. Para demonstrar o fluxo HTTP completo, preparar PostgreSQL, emissor OIDC, cadastros e, para notificações, Kafka. [README](../README.md) e [operações](operations.md) contêm as variáveis. `.env.example` é referência; não é carregado automaticamente pelo Spring.

## 6. Arquitetura explicada pelo código

### 6.1 Monólito modular

Há um projeto Maven, um executável de backend e um PostgreSQL. Os módulos são capacidades de negócio separadas em pacotes. Não são microserviços nem bancos independentes.

Essa decisão permite que selagem, abertura de NC e evento de saída participem de uma transação local. Separar tudo em serviços exigiria coordenar falhas distribuídas sem uma necessidade demonstrada para esta entrega.

```mermaid
flowchart LR
  Web[Frontend Saga-senai] --> HTTP[Adaptadores HTTP]
  APK[Cliente offline futuro] --> HTTP
  HTTP --> App[Casos de uso]
  App --> Domain[Regras em Java puro]
  App --> Port[Portas de persistência e contratos]
  JDBC[Adaptadores JDBC] -. implementam .-> Port
  JDBC --> PG[(PostgreSQL)]
  PG --> Relay[Relay da outbox]
  Relay --> Kafka[Kafka]
  Kafka --> Inbox[Inbox e notificações]
  Inbox --> PG
```

Kafka não recebe todas as chamadas internas. Uma operação de ordem consulta elegibilidade do checklist por Java. Kafka atende a integração assíncrona das notificações.

### 6.2 Clean Architecture

A regra útil é a direção das dependências: o núcleo de negócio não precisa conhecer HTTP, Spring, JDBC ou Kafka para decidir se uma transição é válida.

| Camada | Pergunta que responde | Exemplos |
|---|---|---|
| `domain` | O que pode acontecer com esse conceito? | `Revision`, `Nonconformity`, `RadarMetrics` |
| `application` | Como coordenar a operação e suas fronteiras? | `CompletionService`, `SyncService`, `RadarService` |
| `adapters/in/http` | Como receber e responder à chamada? | `OrderController`, `RadarController` |
| `adapters/out/persistence` | Como ler e gravar no PostgreSQL? | `JdbcOrderRepository`, `JdbcRadarStore` |
| `configuration` | Quais implementações conectar? | `OrderConfiguration`, `RadarConfiguration` |
| `api` | O que outro módulo pode consumir? | `EquipmentAccess`, `DocumentSource` |

O fluxo de execução chega ao banco, mas a dependência de código é invertida: `RadarService` conhece a porta `RadarStore`; o adaptador JDBC implementa essa porta. É a configuração que entrega a implementação concreta ao serviço.

Não é necessário criar uma interface para toda classe. `RadarStore` se justifica pela fronteira de persistência. Uma interface que apenas copia uma classe interna sem consumidor não recebe automaticamente essa justificativa.

### 6.3 DDD no projeto

DDD aparece na linguagem e nas regras: ordem, revisão, NC, ciclo e confirmação são conceitos distintos. Um agregado protege consistência por operações de negócio, em vez de permitir qualquer combinação de setters.

`Revision` decide sobre edição e selagem. `Nonconformity` protege o fluxo de tratamento. `Equipment` protege mudanças de equipamento. Já um catálogo simples pode usar comandos diretos: não foi criado um agregado elaborado apenas para representar uma tabela de nomes.

O limite do agregado não é a árvore inteira do banco. Gerar um PDF não deve carregar todas as intervenções de todos os equipamentos. Referências por ID e projeções pequenas limitam o que cada operação precisa conhecer.

## 7. Quem é dono de cada regra

| Módulo | Responsabilidade | Fronteira para explicar |
|---|---|---|
| `access` | Usuário local, identidade externa, frente e autorização contextual | JWT válido ainda precisa corresponder a usuário ativo no fluxo operacional |
| `fleet` | Equipamento, modelo, fabricante, categoria e lotação | Mudança de frente atual não reescreve histórico |
| `checklists` | Publicação e leitura do formulário versionado | Perguntas publicadas não são editadas livremente |
| `serviceorders` | Ordem, revisão, respostas, fotos, pendências e selagem | Versão evita sobrescrita por cliente antigo |
| `nonconformities` | Classificação, atribuição, intervenção, ciclo e decisão | Executor não aprova a própria correção |
| `documents` | Renderizar e recuperar PDF confirmado | Usa fonte preservada, não os cadastros atuais para reconstruir o passado |
| `scheduling` | Reserva, cancelamento e atendimento | Atendimento usa ID da programação, não apenas uma data |
| `synchronization` | Dispositivo, dependência, hash e recibo | Reenvio recupera resultado sem executar duas vezes |
| `notifications` | Relay, inbox e notificações privadas | Evento pode repetir; notificação não deve duplicar |
| `analytics` | Indicadores e radar | Fórmula e população devem ser explícitas |
| `platform` | Transação, relógio, manifesto, erros e segurança HTTP | Infraestrutura compartilhada não é dona das entidades de negócio |

`api` dentro de um módulo é um contrato Java interno. `/api/v1` é o contrato HTTP externo. As duas coisas não são sinônimas.

Exemplo: na selagem, Execução solicita abertura/vínculo de NC por `NonconformityRegistration`. Quem escreve as tabelas de NC é o módulo de NC. A mesma transação local abrange as duas responsabilidades.

As leituras SQL transversais são exceções deliberadas do banco único, documentadas no [context-map](context-map.md). Não existe uma regra de que todo JOIN entre tabelas de módulos diferentes é proibido. O que não se autoriza é qualquer módulo ganhar um segundo caminho de escrita nos dados de outro.

## 8. Como ler Java e seguir uma requisição

### 8.1 Peças de linguagem que aparecem frequentemente

| Código | Leitura prática |
|---|---|
| `record` | Tipo de dados com componentes definidos; não significa automaticamente entidade ou DTO |
| `interface` | Contrato que uma implementação precisa atender |
| `Optional<T>` | Pode existir ou não um resultado; ausência precisa ser tratada |
| `UUID` | Identificador; não concede autorização e não garante idempotência sozinho |
| `List<T>` | Sequência de elementos tipados |
| `Map<K,V>` | Associação por chave; útil para agregar causas e resultados de consultas |
| `stream().map(...)` | Transformar elementos de uma coleção |
| `Supplier<T>` e lambda | Passar uma operação para execução, por exemplo dentro da transação |
| `throw` | Interromper o caminho normal indicando um problema |
| `Clock` | Dependência de tempo substituível por relógio fixo em testes |
| Construtor com dependências | Torna visível de quais colaboradores a classe precisa |

Um `record` pode conter uma lista mutável; imutabilidade dos componentes não torna automaticamente todo o grafo imutável. Observe onde há cópias ou listas não modificáveis.

`@RestController` registra a borda HTTP; `@GetMapping` e `@PostMapping` relacionam rotas e métodos; `@RequestBody` recebe JSON; `@Valid` ativa validação do corpo; `@AuthenticationPrincipal` obtém a identidade autenticada. `@Bean` conecta instâncias e `@Profile` condiciona a configuração ao perfil.

### 8.2 Trilha A — consulta de ordens

Abra, nesta ordem:

1. [OrderController](../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/OrderController.java), método `list`.
2. [OrderService](../src/main/java/com/asagitech/management/serviceorders/application/OrderService.java), método `search`.
3. [OrderRepository](../src/main/java/com/asagitech/management/serviceorders/application/OrderRepository.java), contrato `search`.
4. [JdbcOrderRepository](../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderRepository.java), implementação `search`.
5. [OrderPage](../src/main/java/com/asagitech/management/serviceorders/application/OrderPage.java), cálculo de `hasNext`.

O controller recebe filtros. O serviço exige acesso à frente e valida página/intervalo. O adaptador aplica os filtros antes de `limit/offset` e calcula contagem e dados em `REPEATABLE_READ`. O controller devolve o array existente e os headers de metadados.

Os nomes das colunas são constantes do código; valores entram como parâmetros SQL. Não se concatena o valor de `equipmentId` diretamente no texto da consulta.

### 8.3 Trilha B — radar

```text
RadarController.calculate
  -> RadarService.calculate
     -> AccessPolicy: identidade e frente
     -> RadarStore.list
        -> JdbcRadarStore: amostras e causas autorizadas
     -> RadarMetrics.totals / pareto / paretoEquipment / reliability
  -> resultado tipado com fórmula, origem e valores
```

Para gravação, siga `RadarController.record` → `RadarService.record` → transação e lock de equipamento → replay ou inserção → constraints no commit.

### 8.4 Trilha C — selagem

Abra `CompletionController`, `CompletionService.seal`, `Revision.requireSealable` e `JdbcCompletionRepository.seal`. Identifique onde cada erro pode ocorrer e por que uma NC não pode ficar aberta se a selagem falhar na mesma transação.

Exercício: explique uma chamada com o vocabulário “entrada, autorização, regra, porta, SQL e resposta”, sem usar apenas “o Spring faz”.

## 9. Algoritmos operacionais

### 9.1 Salvar respostas em lote — A01

Recebe uma revisão, `expectedVersion` e respostas. Verifica acesso, estado editável e correspondência dos itens com o checklist fixado na revisão. Valida o conjunto antes de confirmar a gravação. Depois incrementa a versão da revisão uma vez por lote.

```text
revisão central na versão 3
cliente A envia expectedVersion=3 -> salva -> versão 4
cliente B envia expectedVersion=3 -> conflito 409
```

O lote modifica os itens enviados e preserva as outras respostas. Um erro não deve gravar apenas metade do lote. Uploads também alteram a versão, pois mudam conteúdo que participa da revisão.

### 9.2 Pendências — A02

Para cada item, o servidor considera resposta obrigatória, permissão de NA, observação e evidência exigidas para NC. Foto só conta após os bytes serem aceitos.

“100% respondido” não significa “pode selar”: uma resposta pode existir e ainda faltar observação ou imagem. O percentual de preenchimento visual e a autorização de selagem respondem a perguntas diferentes.

### 9.3 Evidências

O upload aceita PNG/JPEG verificáveis, com limite de tamanho e pixels. O servidor decodifica a imagem e calcula SHA-256. O vínculo precisa apontar para a resposta/item autorizado. Mesmo ID com alvo e bytes iguais permite reenvio; reutilização incompatível conflita.

Download revalida acesso. Saber o UUID do arquivo não permite baixar evidência de outra frente. No MVP os bytes ficam em PostgreSQL, facilitando atomicidade; isso aumenta o custo de armazenamento e backup do banco.

### 9.4 Materializar NC — A03

Selagem exige classificação completa para respostas NC. O UUID da classificação identifica a NC. Na retificação, reutilizar a NC exige a origem/classificação compatível; não se cria outra NC apenas por existir outra revisão.

Não conformidades retiradas do conteúdo de uma retificação não são automaticamente consideradas corrigidas: tratamento e revisão documental têm regras próprias.

### 9.5 Correção verificada — A04

O supervisor atribui responsável e prazo. O responsável submete intervenção, criando ciclo com ID próprio. Outro usuário decide sobre esse ciclo. Uma reprovação encerra a tentativa e permite outra, preservando as ações e decisões anteriores.

O detalhe e a listagem de NC devolvem o `cycleId` aberto. Isso permite que o verificador abra a tela depois, em outra sessão. Após decisão não há ciclo aberto e o campo retorna null. Uma decisão sobre ciclo antigo continua sendo rejeitada.

### 9.6 Manifesto e PDF — A05

O manifesto ordena conteúdo de forma estável e serializa campos com tamanho explícito em bytes UTF-8. Por exemplo, `ação` possui quatro caracteres, mas mais de quatro bytes em UTF-8. Por isso, comprimento em caracteres não substitui comprimento em bytes.

```text
conteúdo ordenado -> manifesto preservado -> SHA-256 do manifesto
usuário confirma esse hash + intenção
PDF é renderizado -> bytes e SHA-256 próprios são preservados
```

O tamanho explícito evita ambiguidade entre delimitadores que também poderiam aparecer nos textos. O hash do PDF é diferente do hash do manifesto porque os bytes são diferentes.

A confirmação registra signatário autenticado e horário central. Isso não implementa certificado digital nem captura de assinatura manuscrita. O `ON CONFLICT DO NOTHING` atual conserva a primeira confirmação por revisão/signatário; uma intenção diferente reenviada é ignorada. Essa é uma limitação conhecida, não uma comparação forte de todo o conteúdo do replay.

### 9.7 Sincronização e perda de ACK

`SyncService` verifica dispositivo proprietário, operação, dependência e hash. O hash considera tipo, payload e dependência. O mesmo ID/conteúdo recupera o recibo; outro conteúdo conflita.

```mermaid
sequenceDiagram
  participant C as Cliente
  participant S as SyncService
  participant B as PostgreSQL
  C->>S: operação O, dispositivo D
  S->>B: comando + recibo na transação central
  B-->>S: commit
  S--xC: resposta perdida
  C->>S: reenvia O com mesmo corpo
  S->>B: consulta recibo e revalida acesso
  S-->>C: resultado preservado
```

Uma transação externa protege o recibo. Um savepoint pode desfazer o comando recusado e ainda persistir a rejeição. Falha técnica desfaz a operação para permitir retry. Dependência pendente e falta de permissão não são tratadas como ACK terminal de sucesso.

O recibo possui `APPLIED`, `CONFLICT` ou `REJECTED`; HTTP 200 não basta para concluir que o comando foi aplicado. O campo `result` do protocolo é uma string JSON persistida.

Isso demonstra o protocolo de servidor. A fila local durável, Room e reinício do APK ainda precisam de aplicativo e testes próprios.

### 9.8 Outbox, Kafka e inbox

Publicar no Kafka antes do commit do negócio poderia notificar algo que depois foi desfeito. Gravar apenas no banco e tentar publicar sem registro durável poderia perder a notificação após uma queda.

A outbox é gravada junto do negócio. O relay procura eventos pendentes e preserva a ordem por agregado. O consumidor usa inbox e unicidades para absorver repetição. Retry e DLT tratam falhas de consumo; o replay operacional da DLT ainda precisa de ferramenta/processo próprio.

Se o broker recebeu o evento e o ACK se perdeu, o relay pode reenviar. A garantia é composição de entrega que pode repetir com consumo idempotente. Não apresente isso como “o Kafka impede qualquer repetição de ponta a ponta”. Push entregue ao aparelho também não é uma garantia já implementada.

### 9.9 Publicação versionada do checklist

`ChecklistService` coordena acesso e publicação; `ChecklistVersion` valida a estrutura e produz sua identidade de conteúdo. O repositório bloqueia o modelo para numerar versões concorrentes. Publicar nova versão do mesmo modelo preserva a anterior e arquiva a publicação anterior conforme o contrato.

Não basta alterar um texto no cadastro e esperar que todas as ordens antigas mudem. A revisão referencia a versão utilizada, cujas perguntas e regras precisam continuar disponíveis. IDs de itens e grupos da nova versão são novos. O mesmo ID de versão com fingerprint compatível permite recuperar a publicação; conteúdo diferente conflita.

A ordem dos grupos/itens enviada no array participa da definição do formulário. Código de item repetido e publicação vazia são exemplos de entrada recusada. As proteções SQL de conteúdo publicado complementam a validação de domínio.

### 9.10 Transferência e baixa de equipamento

Uma transferência encerra o intervalo corrente de lotação e inicia outro, preservando a identidade do equipamento e o histórico. A aplicação exige acesso às frentes envolvidas. Uma ordem já aberta continua com sua frente histórica, mesmo que a máquina passe a trabalhar em outro local.

Baixar o equipamento impede novas ordens e reservas que exigem equipamento ativo; não apaga ordens ou documentos antigos. A atualização usa versão e as regras de concorrência do equipamento. Leia `Equipment`, `EquipmentService` e `JdbcEquipmentRepository` para separar transição de negócio e gravação SQL.

### 9.11 Reserva e atendimento da agenda

`ScheduleService` coordena a reserva e `Reservation` protege suas transições. A agenda trabalha com intervalos e um UUID por reserva. Em termos de intervalos semiabertos, existe sobreposição quando o início de uma reserva é anterior ao fim da outra e o fim é posterior ao início da outra. Encostar o fim de uma no início da seguinte não significa, por si, sobreposição.

O bloqueio é sobre reservas do mesmo equipamento conforme o contrato do backend; não afirmar que todas as regras de disponibilidade de mantenedores do frontend já foram reproduzidas aqui. A concorrência é exercitada por teste com transações independentes.

Atendimento exige `orderId` compatível com equipamento/frente e revisão selada. Duas reservas no mesmo dia são distinguidas pelos IDs. Associar somente “a inspeção do dia” seria ambíguo. Cancelamento e atendimento recebem versão esperada para evitar alteração silenciosa de uma reserva que mudou.

## 10. Radar de métricas: fórmulas e interpretação

### 10.1 Decisão aceita e fonte

O frontend consultado está em `Saga-senai/frontend/src/modules/manutencao/planejamento`. `confiabilidade.ts`, `estimar-confiabilidade.ts` e `regras.ts` continham os cálculos, alimentados por exemplos.

Após comparação, o responsável determinou manter o modo de cálculo do frontend. O [ADR 003](adr/003-radar-frontend-formulas.md) registra essa escolha. Neste contrato, “MTR” referido na conversa corresponde ao MTTR encontrado no código.

As amostras centrais são totais por equipamento/mês, declarados por supervisor e acompanhados de referência de origem. `basis=DECLARED_MONTHLY_TOTALS` é parte da resposta. O banco valida consistência e rastreabilidade, mas não comprova fisicamente se uma hora declarada ocorreu.

Uma amostra não é deduzida da quantidade de NCs. O tempo entre abrir e concluir NC inclui espera e verificação e não deve ser apresentado como tempo ativo de reparo.

### 10.2 Fórmulas

Considere H = soma de horas de operação, P = soma de horas de reparo e F = soma de falhas resolvidas da população autorizada.

| Métrica | Fórmula do contrato | Unidade e ausência de base |
|---|---|---|
| MTBF | H / F | Horas; null se F = 0 |
| MTTR | P / F | Horas; null se F = 0 |
| Disponibilidade | H / (H + P) × 100 | Percentual; null se H + P = 0 |
| R(t) | exp(-t / MTBF) | Proporção; null sem MTBF positivo ou com horizonte inválido |

Exemplo: 100 horas de operação, 20 de reparo e duas falhas resolvidas.

```text
MTBF = 100 / 2 = 50 horas
MTTR = 20 / 2 = 10 horas
Disponibilidade = 100 / 120 * 100 = 83,333...%
R(50) = exp(-50/50) = exp(-1) ≈ 0,367879 = 36,7879%
```

R(t) pressupõe taxa de falhas constante. Não é uma previsão universal, análise de Weibull ou prova de que a máquina não falhará antes de 50 horas. É a estimativa do modelo adotado a partir das amostras informadas.

O MTBF aqui usa **falhas resolvidas**, por decisão de compatibilidade do contrato. Não descrevê-lo como se o backend tivesse implementado a proposta anterior de falhas iniciadas na janela e união de intervalos operacionais.

### 10.3 Por que não fazer média de médias

```text
Mês A: 100 horas / 2 falhas = 50 horas
Mês B:  80 horas / 1 falha  = 80 horas

Média simples: (50 + 80) / 2 = 65 horas
Total correto deste contrato: (100 + 80) / (2 + 1) = 60 horas
```

`RadarMetrics.totals` acumula numeradores e denominador antes de dividir. Cada mês da série passa pela mesma regra. Meses sem amostras têm somas vazias e razões null; não se inventa um MTBF zero.

### 10.4 Pareto passo a passo

O algoritmo agrega causas, ordena quantidades decrescentes, desempata e acumula percentuais. Com cinco ocorrências:

| Causa | Quantidade | Soma acumulada | Percentual acumulado |
|---|---:|---:|---:|
| Vazamento | 3 | 3 | 60% |
| Desgaste | 1 | 4 | 80% |
| Elétrica | 1 | 5 | 100% |

Entre quantidades empatadas o nome participa do desempate; o quadro acima é ilustrativo. O código usa ordenação de nomes em pt-BR e um desempate final estável. O acumulado é arredondado com `Math.round`.

80/20 é uma interpretação possível dos dados, não uma constante inserida no resultado. Não se cortam grupos antes de formar o denominador. Para G grupos e N causas/amostras processadas, a agregação é linear e a ordenação custa aproximadamente O(G log G); a leitura do banco também faz parte do custo real.

Equipamentos são agrupados por UUID. Se a frota mudar de FL-001 para FL-RENAMED, a contagem continua pertencendo à mesma máquina. O rótulo usa o snapshot mais recente da população consultada.

### 10.5 Coleta e consulta

POST `/api/v1/indicators/radar/records`, por usuário com `maintenance:supervise` e acesso ao equipamento:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "equipmentId": "22222222-2222-4222-8222-222222222222",
  "period": "2026-01",
  "operatingHours": 100,
  "repairHours": 20,
  "resolvedFailures": 2,
  "sourceReference": "Boletim operacional conferido pela supervisão",
  "causes": [{"name": "Vazamento", "quantity": 2}]
}
```

Os UUIDs são exemplos; substitua por equipamentos realmente provisionados. A soma das causas deve coincidir com F. Horas precisam ser finitas e não negativas; causas têm quantidade positiva. Uma amostra por equipamento/mês impede dupla contagem. Reenvio idêntico do ID recupera o registro; conteúdo diferente ou outro ID no mês já ocupado gera conflito.

Consulta: `GET /api/v1/indicators/radar?workFrontId=<uuid>&from=2026-01&to=2026-03&horizonHours=50`. A janela é mensal, inclusiva no início e exclusiva no fim; são admitidos até 120 meses. `equipmentId` é opcional.

A resposta informa versão da fórmula, basis, status, apuração, tamanho da amostra, IDs de origem, totais, série, Pareto e R(t). GET `/records/{id}`, dentro da mesma base do radar, permite conferir a fonte. Há um contrato legado `/indicators` que continua sem cálculo de confiabilidade por eventos/intervalos; o frontend do novo radar deve usar `/indicators/radar`.

Amostras são imutáveis. Ainda não há retificação de amostra com substituição versionada. Um boletim incorreto não deve ser “corrigido” pela inclusão de outra amostra que some os mesmos fatos.

### 10.6 Outros indicadores centrais

`JdbcDashboardQuery` implementa a projeção de ordens, NCs e agenda. As fórmulas detalhadas estão em [algorithms.md](algorithms.md).

| Grupo | Indicadores e cuidados |
|---|---|
| Execução | Ordens concluídas por primeira selagem; últimas revisões seladas fornecem o conteúdo |
| Conformidade | Respostas conformes / respostas aplicáveis; NA não entra no denominador |
| Pendências | NCs atuais pendentes, críticas, atrasadas e sem prazo |
| Coortes | NCs abertas na janela, comparadas por tratamento/conclusão |
| Tempo de NC | Diferença abertura–conclusão; não é MTTR |
| Agenda | Reservas por início, atendimento por ID e vencimento real |
| Produtividade | Autor da primeira selagem, com desempate estável |
| Recorrência | Equipamento/componente/defeito; limiar atual informado na resposta |

Fotos ou revisões adicionais não devem multiplicar a contagem de ordens. IND13 não representa um motor completo de reconstrução temporal arbitrária: há histórico de fatos preservados e limitações documentadas.

## 11. Banco, transações e concorrência

O estado aplicado possui 12 migrations e 36 tabelas. O modelo aplicado foi exportado do PostgreSQL; o modelo alvo expandido contém capacidades futuras e não é prova de implementação.

### 11.1 Normalização e snapshots

UUID como chave não comprova 3FN. É preciso analisar dependências funcionais. Referências do formulário são derivadas por revisão/grupo para evitar repetir vínculos desnecessários. Já o manifesto, PDF, frente/frota histórica e envelopes de eventos são redundâncias deliberadas com uma finalidade temporal ou operacional.

O snapshot não deve ser reconciliado cegamente com o cadastro atual: isso apagaria o contexto histórico que se pretende preservar.

### 11.2 Garantias em duas camadas

A aplicação rejeita operações inválidas com vocabulário do negócio. O banco também usa FKs, unicidades, checks e triggers. Um script SQL que contorne o controller não deve conseguir alterar documento histórico livremente.

Na V12, amostra e causas são inseridas em mais de uma instrução. A constraint de soma é diferida até o commit, para verificar o conjunto completo. Se a soma não corresponder às falhas resolvidas, o commit falha. Também há unicidade equipamento/mês e proteção contra update/delete.

### 11.3 Concorrência

`expectedVersion` detecta cliente desatualizado. Locks serializam trechos que disputam consistência. Constraints defendem unicidade mesmo quando mais de uma requisição tentou criar o mesmo fato.

A ordem dos locks é parte do desenho: equipamento antes de reserva; ordem antes de revisão; NC antes de ciclo. Adquirir os mesmos recursos em ordens opostas pode produzir deadlock. Consulte as ordens completas em [context-map](context-map.md).

`DatabaseTransactions` usa `TransactionTemplate` com propagação `NESTED`. Fora de uma transação existente, há a transação da operação; dentro de uma existente, o savepoint permite o comportamento exigido pela sincronização. Não explicar isso como “cada módulo faz um commit independente”.

## 12. Segurança e contratos com o frontend

Há três verificações diferentes:

1. Token autenticado: o Resource Server verifica JWT conforme configuração do ambiente.
2. Escopo: `orders:read`, `orders:write`, `catalog:write`, `maintenance:write` ou `maintenance:supervise`.
3. Contexto: usuário local ativo, frente, propriedade do dispositivo e estado da operação, conforme o caso.

Ter escopo de escrita não implica automaticamente escopo de leitura. A identidade do ator vem da autenticação, não de um `actorId` livre no corpo.

O bootstrap de usuários/frentes é uma exceção administrativa aceita: JWT com `catalog:write` pode provisionar a identidade inicial sem já existir como usuário local. Isso evita dependência circular e exige cuidado com a concessão desse escopo no provedor. Não significa que qualquer identidade possa executar ordens.

### 12.1 Contratos

As consultas HTTP possuem tipos explícitos para o OpenAPI. Mapas que ainda aparecem em `AccessDirectory` ou adaptadores SQL não significam que a resposta externa perdeu seu DTO. A conversão ocorre na borda.

Erros usam `code`, `detail` e `fieldErrors`. Exemplos de status: 401 para autenticação ausente/inválida; 403 para acesso insuficiente; 409 para conflito; 422 para regra/validação de corpo; 400 para formato HTTP/JSON inválido. Não exponha stack trace como mensagem de negócio.

GET de ordens preserva array v1. Total, limite, offset e indicação de próxima página ficam nos headers. `from/to` dessa consulta são instantes de abertura; no radar são meses. A equipe deve saber explicar essa diferença de contrato.

CORS ou proxy de mesma origem ainda precisam ser configurados para o ambiente de integração. O frontend não deve calcular novamente um total a partir de apenas uma página nem esconder um conflito 409 com sobrescrita silenciosa.

## 13. Testes e qualidade de código

Última evidência anterior a este guia: `mvnw.cmd -o verify`, com **80 testes: 54 rápidos e 26 de integração, zero falhas, erros ou ignorados**, conforme [validation.md](validation.md). Este documento não executa novamente a suíte apenas para repetir a contagem. Ao mudar o código, obtenha uma nova evidência.

### 13.1 Tipos de teste

| Tipo | Evidência | O que não demonstra sozinho |
|---|---|---|
| Domínio Java | Fórmula/transição com dados controlados | DDL, rollback e autenticação real |
| Aplicação com fakes | Coordenação de fronteiras | Comportamento do motor PostgreSQL |
| Integração HTTP/PostgreSQL | JSON, autorização contextual, persistência e constraints | Funcionamento visual de todas as telas |
| Kafka embarcado | Replay/inbox e fluxos de mensageria exercitados | Todos os desastres possíveis de um cluster |
| ArchUnit | Dependências e fronteiras Java | Correção semântica de todo SQL |

Abra `ServiceOrderApiIT` e escolha os testes `orderSearchFiltersBeforePaginationAndReturnsTotals`, `radarUsesCentralSamplesAndFrontendFormulas`, `requiresAnotherVerifierAndPreservesRejectedCycles` e `syncReturnsDurableReceiptAfterLostAcknowledgement`. Observe preparação, ação e resultado. O teste de radar também mostra que renomear a frota não divide seu Pareto.

Os testes usam `jwt()` para autorização. Eles não validam a assinatura de um token de um emissor real. PostgreSQL temporário é o motor real; ele não equivale a SQLite nem a um mapa em memória.

### 13.2 TDD e evidência histórica

O processo exigido em [AGENTS.md](../AGENTS.md) é: exemplo observável → teste que falha pelo motivo esperado → implementação → regressões/refatoração. Falha de compilação não comprova a regra de negócio.

Nesta sessão foram observadas fases vermelhas: ausência de `cycleId`, erro 401 sem `code`, ausência do 401 no OpenAPI, listagem sem header de total e rota de coleta do radar retornando 403. Depois vieram as implementações e verificações verdes.

Não se deve deduzir pelo Git que cada linha do projeto nasceu em TDD. Os commits recentes separam implementação, testes compartilhados e documentação; seus pontos intermediários não foram todos testados isoladamente. A evidência declarada é do conjunto final.

### 13.3 Como defender qualidade sem adjetivos vazios

Mostre um caso:

- Responsabilidade: `RadarMetrics` calcula; `RadarService` autoriza/coordena; `JdbcRadarStore` persiste.
- Inversão: aplicação depende de porta, com implementação entregue por configuração.
- Segurança: download e replay revalidam acesso, não apenas a lista inicial.
- Consistência: versão, lock e constraint tratam problemas diferentes.
- Legibilidade: métodos com nome de negócio e ausência de setters que saltem estados.
- Manutenção: migration com a feature, ADR para decisão duradoura e contrato atualizado.

Também reconheça as contrapartidas: SQL explícito exige mapeamento manual; bytes no banco ampliam backup; amostras imutáveis exigem contrato futuro de correção; fonte declarada não é telemetria automática. Qualidade é uma escolha verificável com custos conhecidos.

## 14. IA, harness e prompts: como explicar o processo

### 14.1 O que foi observado e o que precisa ser complementado

Há evidência nesta sessão de assistência por Codex: leitura da codebase e do frontend, esclarecimento de fórmulas, edição de código, execução de comandos/testes, interpretação de falhas, documentação e organização de commits. O repositório possui instruções, especificações, ADRs e testes que sustentam esse trabalho.

Isso não informa, sozinho, todas as ferramentas usadas pela equipe ao longo do projeto. Preencham antes da apresentação: produto/interface utilizada por cada integrante, modelo quando confirmado, tarefas realmente assistidas, responsáveis por revisão e exemplos de decisões próprias. Não inventem percentual de código gerado, custo, tempo economizado ou participação de pessoas.

Não foi encontrada dependência de um modelo generativo como requisito de execução deste backend. IA como ferramenta de desenvolvimento e IA como funcionalidade chamada pelo produto são situações distintas. As fórmulas do radar são determinísticas; não fazem uma consulta a um LLM para produzir o resultado.

### 14.2 O que chamamos de harness

Neste guia, harness é o ambiente de trabalho que conecta o agente às instruções, ao contexto, às ferramentas e às verificações. Inclui o repositório e a IDE, arquivos de orientação, shell, edição de arquivos, ferramentas disponíveis, limites de acesso, testes e revisão dos resultados.

O prompt orienta uma tarefa; o harness fornece condições para executá-la e observar resultados. Uma instrução “faça um backend de qualidade” é insuficiente se faltam contrato, código existente e forma de verificar o comportamento.

O Codex oferece instruções de projeto por `AGENTS.md`, com orientações de diretórios mais próximos compondo o contexto aplicável. A documentação oficial explica a descoberta desses arquivos. Isso é um mecanismo de orientação; um teste e uma constraint continuam necessários para comprovar uma garantia. [Documentação de AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md).

Limites de ferramentas e necessidade de aprovação dependem da configuração da sessão. A capacidade de executar comandos não substitui autorização de negócio nem revisão. A recomendação para a equipe é permitir somente os acessos necessários à tarefa e revisar ações de publicação ou alteração de dados. [Aprovações e segurança do agente](https://learn.chatgpt.com/docs/agent-approvals-security).

### 14.3 Como o repositório funciona como contexto persistente

| Artefato | Papel para humanos e agente |
|---|---|
| `AGENTS.md` | Convenções de arquitetura, testes, idioma e critérios de pronto |
| `docs/implementation-prompt.md` | Regras e visão de produto ampla |
| `specs/*/spec.md` | Comportamentos observáveis e contratos |
| `plan.md` | Desenho proposto e fronteiras |
| `tasks.md` | Trabalho verificável e resultados |
| `docs/adr` | Decisões aceitas e suas consequências |
| Código e testes existentes | Restrições reais de compatibilidade e execução |
| Git e relatórios | Mudanças revisáveis e evidência de resultados |

Não foi encontrada uma instalação local de Spec Kit em `.specify` no estado consultado. A estrutura de especificações não comprova que algum comando dessa ferramenta tenha sido executado. Da mesma forma, a existência de suporte a skills não comprova uso de todas elas em todo o desenvolvimento.

### 14.4 Ciclo recomendado de condução

```text
Contextualizar -> investigar -> formular aceite -> testar
       -> implementar -> verificar -> revisar diff -> registrar decisão/commit
```

Manipular o harness, aqui, significa organizar esse trabalho: apontar o repositório correto, fornecer contratos relevantes, limitar o escopo, acompanhar as ferramentas e corrigir a direção por evidência. Não significa tentar contornar permissões ou confiar que um prompt substitui verificação.

Um caso concreto foi o radar. A investigação encontrou uma divergência entre a proposta do backend e os cálculos do frontend. O responsável decidiu explicitamente preservar o frontend. A mudança foi registrada no ADR, implementada em Java e conferida com exemplos numéricos e testes. Esse é um exemplo melhor para a banca que uma afirmação genérica de que “a IA entendeu tudo”.

### 14.5 Prompts didáticos para repetir o método

Os blocos seguintes são modelos propostos, não logs históricos.

**Investigação com evidência:**

```text
Leia AGENTS.md, a especificação da feature e os testes existentes.
Explique a operação de selagem pelos arquivos realmente usados.
Para cada garantia, indique a classe, a transação e o teste correspondente.
Não altere código nesta etapa e distinga implementação de intenção documental.
```

**Aceite de uma mudança:**

```text
Amplie GET /service-orders com equipmentId, status e período de abertura [from,to).
Preserve o array JSON v1. Inclua total e paginação em headers.
Aplique autorização e filtros antes de paginar.
Escreva a regressão HTTP/PostgreSQL e confirme a falha esperada antes de implementar.
Não mude o significado dos estados da ordem.
```

**Conferência de algoritmo:**

```text
Compare RadarMetrics com os cálculos de confiabilidade e Pareto do frontend.
Confira unidades, denominador, ausência de dados, média de médias e desempate.
Mostre divergências com exemplos numéricos antes de decidir nova semântica.
Depois da decisão, registre fórmula versionada e testes de regressão.
```

**Explicação para aprendizado:**

```text
Explique RadarService.calculate como se eu estivesse começando em Java.
Mostre o tipo de cada variável e por que ela existe.
Separe autorização, consulta, agregação e montagem da resposta.
Ao final, faça três perguntas para eu responder sem consultar sua explicação.
```

**Revisão adversarial:**

```text
Revise este diff procurando vazamento entre frentes, perda de histórico,
duplicação por retry e contagem multiplicada por JOIN.
Para cada achado, indique um cenário reproduzível e o teste necessário.
Não proponha abstrações ou dependências sem consumidor atual.
```

**Fechamento verificável:**

```text
Execute a verificação da fatia, revise o diff e atualize os contratos alterados.
Relate comando, resultado observado e limitações.
Separe falha de negócio de falha de ambiente.
Não declare navegador, OIDC ou APK testados se somente MockMvc foi executado.
```

O que melhora esses prompts é a combinação de objetivo, contexto, restrições e aceite. “Refatore tudo para ficar profissional” não oferece o mesmo critério de revisão.

### 14.6 Um exemplo real de correção durante o trabalho assistido

Na implementação do radar, um trigger inicialmente tentou acessar campos de `NEW` de duas tabelas com estruturas diferentes. A execução com PostgreSQL encontrou o erro e o endpoint retornou 500 no teste. A implementação foi corrigida para obter o identificador compatível com a tabela de origem, e a integração voltou a passar.

Também houve uma asserção numérica que esperava `Double`, enquanto o leitor de JSON entregava `BigDecimal`. A fórmula retornava o valor correto, mas o teste precisava comparar com o tipo adequado. São problemas distintos: um defeito de implementação no primeiro caso e um ajuste da asserção no segundo.

Esses exemplos ajudam a explicar o papel do harness: executar, observar e corrigir, em vez de aceitar a primeira edição porque ela parece plausível. Compilar não teria demonstrado a correção do trigger no PostgreSQL.

### 14.7 Responsabilidade humana

Um roteiro honesto para a fala:

> “Usamos IA para apoiar análise, implementação, testes e documentação. As regras foram explicitadas em arquivos do repositório e as mudanças foram verificadas por execução. Quando apareceu uma divergência de fórmula, a decisão de produto foi humana e registrada. Nossa responsabilidade é compreender, revisar e demonstrar o código entregue.”

Para sustentar essa fala, cada integrante deve conseguir explicar um caso de uso e resolver uma alteração pequena. Um texto produzido por IA não prova entendimento da equipe; o ensaio com código aberto ajuda a demonstrá-lo.

## 15. Roteiro de demonstração

### 15.1 Preparar antes, sem depender de improviso

Confirmar JDK, dependências em cache, banco de demonstração dedicado, emissor e tokens válidos. Preparar usuários de frentes distintas e dois usuários na mesma frente para a verificação independente. Não expor tokens, senhas ou dados reais da empresa no projetor.

Ensaiar a sequência com UUIDs novos e anotar versões retornadas pelo servidor. Não copiar `expectedVersion=1` em todos os comandos. Não alterar produção para facilitar a demonstração.

### 15.2 Sequência sugerida

| Etapa | Ação | O que explicar |
|---|---|---|
| 1 | Mostrar mapa dos módulos | Um deploy e responsabilidades delimitadas |
| 2 | Acessar dados de outra frente e obter recusa | Autorização no servidor |
| 3 | Abrir ordem/revisão e responder | Identidades e versão |
| 4 | Tentar selar com pendência | Regra antes da persistência final |
| 5 | Resolver evidência/classificação e selar | Transação e preservação |
| 6 | Confirmar e emitir PDF | Hash do conteúdo e hash do arquivo |
| 7 | Submeter e verificar NC com outro usuário | Ciclo corrente e segregação |
| 8 | Consultar radar com amostra conferida | Fonte, fórmulas e unidade |
| 9 | Mostrar um teste e seu resultado | Garantia reproduzível |

Para a matemática, usar dados isolados que produzam resultado fácil de conferir. Se a janela contiver outras amostras, os totais serão diferentes do exemplo. Identificar os dados como demonstrativos; não incorporá-los aos totais operacionais de um ambiente real.

### 15.3 Alternativa se faltar infraestrutura

Com cache e infraestrutura temporária dos testes disponíveis, executar testes selecionados e navegar pelo código. Mostrar os relatórios como evidência do backend. Isso é uma demonstração de integração automatizada, não uma execução manual no navegador com OIDC real.

Health no perfil base não substitui essa demonstração. Evitar alterar segurança para aceitar qualquer token apenas para a apresentação.

## 16. Roteiro de apresentação e preparação da equipe

### 16.1 Distribuição sugerida de 30 minutos

| Tempo | Conteúdo | Responsável sugerido |
|---|---|---|
| 0–3 min | Problema empresarial e fluxo do usuário | Pessoa que domina contexto e requisitos |
| 3–8 min | Módulos, camadas e direção das dependências | Pessoa que percorreu configuração e serviços |
| 8–14 min | Respostas, selagem, NC e consistência | Pessoa que estudou o fluxo operacional |
| 14–20 min | Radar com exemplo numérico e origem | Pessoa que domina fórmulas e testes |
| 20–24 min | IA, harness e prompts com caso real | Pessoa que pode relatar o processo efetivo |
| 24–28 min | Demonstração e testes | Uma pessoa opera, outra explica |
| 28–30 min | Limites, próximos passos e perguntas | Equipe |

Essa divisão é uma proposta, não a atribuição histórica do trabalho. Se houver menos pessoas ou outro tempo disponível, agrupar blocos. Todos precisam conhecer o fluxo principal para não depender de um único integrante.

### 16.2 Preparação até sexta-feira

**Quarta-feira, 9/12:** estudar produto, atribuir trilhas e preencher dados reais de equipe/empresa. Cada pessoa apresenta uma classe e um teste aos colegas.

**Quinta-feira, 10/12:** ensaiar a demonstração completa no ambiente que será usado; revisar matemática; simular perguntas; guardar relatórios e roteiro de contingência sem segredos.

**Sexta-feira, 11/12:** conferir versão do código e ambiente, preparar as abas e evitar alterações grandes não ensaiadas. Reexecutar verificações se houver mudanças relevantes.

### 16.3 Ficha que a equipe deve preencher

```text
Empresa e necessidade confirmada:
Integrantes e contribuição efetiva de cada um:
Ferramentas de IA realmente utilizadas:
Decisões de negócio tomadas pela equipe/cliente:
Ambiente em que a demonstração foi ensaiada:
Commit exato apresentado:
Comando e resultado da última verificação:
Pendências que serão declaradas:
```

## 17. Perguntas para ensaio

| Pergunta | Elementos de uma resposta sustentada |
|---|---|
| Por que monólito? | Transação local, um deploy e fronteiras por capacidade; custo distribuído evitado |
| Onde está a Clean Architecture? | Regra pura, porta da aplicação, adaptador JDBC e configuração conectando |
| Por que usar interface em RadarStore? | Fronteira real de persistência, não duplicação cosmética de classe |
| Onde está o DDD? | Linguagem, agregados pequenos e transições protegidas |
| Por que UUID não resolve duplicidade sozinho? | ID precisa de comparação de conteúdo e unicidade contextual |
| O que ocorre com duas gravações na mesma versão? | Uma confirma; outra recebe conflito, sem sobrescrita silenciosa |
| O que impede uma escrita SQL inválida? | Constraints e triggers verificadas no PostgreSQL |
| O que ocorre se a internet cair depois do commit? | Retry encontra recibo; não deve executar a mesma operação outra vez |
| Kafka garante exatamente uma entrega? | Pode haver repetição; inbox e unicidades protegem resultado do consumidor |
| Como o Pareto chega a 100%? | Divide acumulado pelo total da população, depois arredonda |
| Por que o MTBF total não é média dos meses? | Numeradores e falhas precisam ser somados antes da divisão |
| Uma NC é uma falha? | Não necessariamente; o radar usa outra fonte de fatos |
| O que significa null? | Ausência de denominador/base definida, diferente de medida zero |
| R(t) é previsão de IA? | Modelo exponencial determinístico sob hipótese de taxa constante |
| O sistema tem assinatura digital? | Confirmação autenticada com hash; certificado digital não implementado |
| O que os 80 testes provam? | Cenários específicos executados; não homologação universal ou carga de produção |
| Como provar que a IA não decidiu tudo? | Mostrar aceite humano do radar, ADR, teste e revisão; complementar com relato real da equipe |
| Como explicar trecho desconhecido? | Identificar entrada/saída e dependências, executar teste e investigar; não inventar explicação |

Exercícios sem consultar o guia:

1. Desenhar o caminho de uma confirmação até o banco.
2. Calcular MTBF/MTTR para dois meses com quantidades de falhas diferentes.
3. Explicar por que trocar o rótulo da frota não troca a identidade da máquina.
4. Encontrar no código a diferença entre o erro HTTP e o recibo de sync.
5. Escolher uma limitação e propor um aceite concreto para evoluí-la.

## 18. Limites que precisam ser ditos com clareza

| Tema | Estado desta entrega |
|---|---|
| Frontend | Código externo consultado; troca das fontes de exemplo pelo radar central ainda precisa de integração |
| OIDC e navegador | Falta evidência de homologação com emissor real e fluxo completo no navegador |
| Android | Backend de sync existe; APK, fila local e testes de reinício não foram entregues neste repositório |
| Radar | Totais mensais declarados; sem coleta automática por eventos e sem retificação versionada de amostras |
| Tratamento | Uma intervenção por submissão; fotos de correção e reabertura/cancelamento públicos ainda pendentes |
| Confirmação | Sem certificado digital; leitura detalhada das confirmações e replay com intenção diferente precisam evoluir |
| Notificações | Kafka/inbox existem; push e replay operacional de DLT permanecem pendentes |
| Operação | CI, readiness, carga, restauração de backup e monitoramento precisam de evidência própria |

Uma conclusão possível para a apresentação:

> “O backend possui regras e contratos executáveis para o fluxo central e para o radar. Conseguimos mostrar como os dados são autorizados, preservados e calculados. A integração e a operação têm próximos passos identificados, e distinguimos o que foi testado do que ainda depende de homologação.”

## 19. Referências e trilhas de leitura

- [Entrada e execução](../README.md).
- [Regras de trabalho e TDD](../AGENTS.md).
- [Estado atual](../PROJECT-STATUS.md).
- [Arquitetura](architecture.md) e [contextos/propriedade de dados](context-map.md).
- [Trilha Java/Spring/DDD](learning/README.md) e [mapa da codebase](learning/03-codebase-map.md).
- [Contrato HTTP](api-guide.md), [algoritmos](algorithms.md) e [offline](offline-guide.md).
- [Banco e normalização](database-guide.md), [modelo aplicado](database/applied-model.dbml) e [modelo alvo](database/target-model.dbml).
- [ADR 001: modelos explícitos](adr/001-explicit-domain-models.md), [ADR 002: contextos](adr/002-business-context-boundaries.md) e [ADR 003: radar](adr/003-radar-frontend-formulas.md).
- [Especificação do radar](../specs/radar/spec.md), [integração frontend](../specs/frontend-integration/spec.md) e [ordens](../specs/service-orders/spec.md).
- [Validação observada](validation.md), [operação](operations.md) e [convenções de commit](commit-guide.md).
- [RadarMetrics](../src/main/java/com/asagitech/management/analytics/domain/RadarMetrics.java), [RadarService](../src/main/java/com/asagitech/management/analytics/application/RadarService.java), [RadarStore](../src/main/java/com/asagitech/management/analytics/application/RadarStore.java) e [RadarConfiguration](../src/main/java/com/asagitech/management/analytics/configuration/RadarConfiguration.java).
- [RadarMetricsTest](../src/test/java/com/asagitech/management/analytics/domain/RadarMetricsTest.java), [ServiceOrderApiIT](../src/test/java/com/asagitech/management/ServiceOrderApiIT.java) e [ArchitectureTest](../src/test/java/com/asagitech/management/ArchitectureTest.java).

Para apresentar o histórico recente, os commits `5e3694b`, `7a40c97`, `1dccc04`, `7886f98` e `f5fac11` separam contratos, consultas, radar, testes compartilhados e documentação. Não reconstituem toda a história da equipe nem provam, isoladamente, quem tomou cada decisão. O compromisso de quem apresenta é conectar a explicação a evidências reais.
