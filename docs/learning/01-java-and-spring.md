# 01 — Java e Spring na prática do FLAPA

Este guia explica os recursos da linguagem e do Spring que você encontra neste projeto. O objetivo é conseguir ler o fluxo de uma operação real, sem precisar aprender todos os recursos de Java antes.

Pré-requisito: saber criar uma classe, chamar um método, usar `if` e percorrer uma coleção. Depois deste texto, siga para [domínio e arquitetura](02-domain-and-architecture.md).

## 1. O programa que estamos executando

O FLAPA é um backend: recebe requisições, verifica acesso, aplica regras e guarda dados. O navegador ou APK é o cliente. PostgreSQL é o banco. Kafka transporta eventos para notificações. O backend inteiro é iniciado por um único programa Java.

Abra [ManagementApplication.java](../../src/main/java/com/asagitech/management/ManagementApplication.java). O método `main` chama `SpringApplication.run`. A anotação `@SpringBootApplication` habilita a configuração automática e a descoberta de componentes a partir do pacote `com.asagitech.management`.

O [pom.xml](../../pom.xml) fixa Java 25 e contém as dependências. Maven baixa essas bibliotecas, compila o código, executa testes e empacota o aplicativo. O Wrapper, [mvnw.cmd](../../mvnw.cmd), permite usar a distribuição Maven definida pelo projeto.

Não confunda essas responsabilidades:

| Elemento | Responsabilidade |
|---|---|
| JDK | Compilar e executar Java |
| Maven | Organizar build, dependências e testes |
| Spring Boot | Preparar a aplicação e conectar infraestrutura |
| Spring MVC | Traduzir requisições HTTP em chamadas Java |
| Spring Security | Autenticar e verificar escopos nas rotas |
| JDBC | Executar SQL e ler resultados relacionais |
| Flyway | Aplicar mudanças versionadas no banco |

Neste repositório, JDBC é explícito. Não há uma entidade JPA sendo salva automaticamente pelo Hibernate.

## 2. Pacote, classe, objeto e método

Um pacote organiza nomes. O caminho `fleet/application/EquipmentService.java` corresponde ao pacote `com.asagitech.management.fleet.application`. O primeiro trecho identifica o projeto; `fleet` identifica a capacidade de negócio; `application` indica a responsabilidade arquitetural.

Uma classe define um tipo. Um objeto é uma instância desse tipo. Um método é uma operação que o objeto disponibiliza. Em [EquipmentService](../../src/main/java/com/asagitech/management/fleet/application/EquipmentService.java), `transfer` representa a intenção de transferir um equipamento.

Leia a assinatura antes do corpo:

```java
public Equipment transfer(String subject, UUID id, long version, UUID front)
```

- `public`: outros objetos podem chamar o método.
- `Equipment`: o resultado será o equipamento após a operação.
- `subject`: identidade externa, obtida do JWT pelo controller.
- `id`: equipamento que sofrerá a operação.
- `version`: versão que o cliente acredita ser a atual.
- `front`: frente de destino.

O método não recebe um usuário arbitrário escolhido no JSON. A identidade do ator vem da autenticação.

Os campos `private final` do serviço guardam suas dependências. `private` restringe o acesso. `final` impede trocar a referência depois da construção; isso não torna automaticamente todo o objeto referenciado imutável.

## 3. Records: carregar dados com clareza

Abra [Equipment.java](../../src/main/java/com/asagitech/management/fleet/domain/Equipment.java). Ele é um `record` com identidade, modelo, frente, número de frota, situação e versão. Java fornece construtor, métodos de leitura como `id()` e `version()`, além de `equals`, `hashCode` e `toString` baseados nos componentes.

O construtor compacto `public Equipment { ... }` acrescenta validações antes de aceitar o objeto. Ele recusa identidades ausentes, frota vazia ou longa e versão menor que 1. Também remove espaços nas pontas e converte a frota para maiúsculas.

O record não fornece setters. Para representar uma transferência, `transfer` devolve outro `Equipment`. O objeto anterior permanece com a frente anterior.

```java
var before = new Equipment(id, modelId, originId, " fl-001 ", true, 1);
var after = before.transfer(destinationId);
// before continua na origem; after está no destino e possui versão 2.
```

Os identificadores acima são variáveis UUID que o exemplo pressupõe existentes. O teste completo está em [EquipmentTest](../../src/test/java/com/asagitech/management/fleet/domain/EquipmentTest.java).

Um record pode ter comportamento. O projeto usa esse recurso para combinar estado e operações de negócio. Por outro lado, um record com uma lista ou um array não ganha imutabilidade profunda automaticamente. Por isso [Evidence](../../src/main/java/com/asagitech/management/serviceorders/domain/Evidence.java) e [EvidenceFile](../../src/main/java/com/asagitech/management/serviceorders/application/EvidenceFile.java) fazem cópias dos bytes, e coleções de domínio precisam de proteção equivalente.

Também existem classes com estado mutável controlado, como [ServiceOrder](../../src/main/java/com/asagitech/management/serviceorders/domain/ServiceOrder.java). A regra arquitetural é controlar mudanças por operações válidas; não é converter tudo em record.

## 4. Interfaces: um contrato com consumidor

[EquipmentRepository](../../src/main/java/com/asagitech/management/fleet/application/EquipmentRepository.java) é uma interface. Ela declara o que a aplicação precisa fazer com a persistência, sem escolher SQL, conexão ou biblioteca.

Por exemplo:

```java
Optional<Equipment> find(UUID id, boolean lock);
```

A declaração diz que uma busca pode encontrar um equipamento ou não. O booleano informa se a implementação deve bloquear o registro durante a operação transacional. Não há corpo SQL nessa interface.

[JdbcEquipmentRepository](../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentRepository.java) implementa o contrato. A palavra `implements` é a ligação entre interface e implementação. O compilador exige que a classe forneça os métodos necessários.

O serviço depende do contrato. Em execução, recebe a implementação JDBC; em um teste de aplicação, poderia receber um fake que mantém dados em memória. Essa separação permite testar a coordenação sem abrir um banco para cada cenário.

Uma interface não é obrigatória para toda classe. Aqui ela se justifica pela fronteira de persistência. `EquipmentService` não precisa de uma interface duplicando cada um de seus métodos.

## 5. Tipos que aparecem frequentemente

| Tipo ou recurso | Como ler no FLAPA |
|---|---|
| `UUID` | Identificador, inclusive gerado pelo cliente para preservar identidade offline |
| `long` | Número inteiro usado, por exemplo, como versão de concorrência |
| `Instant` | Um instante na linha do tempo, armazenado e transportado com referência UTC |
| `Clock` | Fonte de tempo injetável; o teste pode fixar o horário |
| `List<T>` | Coleção ordenada de elementos do tipo T |
| `Map<K,V>` | Associação entre uma chave e um valor; aparece em projeções e pendências |
| `Set<T>` | Coleção sem duplicação; útil para detectar item repetido |
| `Optional<T>` | Resultado que pode estar ausente |
| `enum` | Conjunto explícito de alternativas, como `DRAFT` e `SEALED` |
| `var` | O compilador infere o tipo a partir da expressão; a variável continua tendo tipo fixo |

`List<Equipment>` significa lista de equipamentos. Os símbolos `<...>` indicam parâmetros de tipo, chamados generics. Eles permitem ao compilador detectar, por exemplo, a tentativa de colocar texto onde deveria haver um equipamento.

`Map<String, Object>` é mais flexível e aparece em consultas que retornam projeções. Ele não oferece o mesmo contrato estático de um record com campos definidos. Não use essa flexibilidade para substituir um agregado de negócio.

Em `Optional`, `orElseThrow(...)` transforma ausência em erro explícito. Chamar `get()` sem primeiro garantir presença pode gerar uma exceção técnica que não explica o problema de negócio.

## 6. Lambdas e streams sem mistério

Uma lambda representa comportamento que será chamado por outra função. Em:

```java
return transactions.execute(() -> {
  // trabalho que deve participar da transação
  return result;
});
```

`() -> { ... }` é uma função sem parâmetros. `result` é ilustrativo: no código real, cada operação devolve seu resultado concreto. A transação executa essa função e controla commit ou rollback.

O contrato [TransactionRunner](../../src/main/java/com/asagitech/management/platform/api/TransactionRunner.java) usa `<T>` e `Supplier<T>`: aceita uma função que produz T e devolve esse mesmo tipo. Assim, o mesmo mecanismo atende operações que retornam equipamentos, ordens ou recibos.

Em `EquipmentService.history`, `stream().filter(...).toList()` percorre as lotações e monta uma lista apenas com as que o usuário pode consultar. O filtro testa autorização para cada frente e omite lotações proibidas; outros erros continuam sendo propagados. Esse trecho não atualiza o banco.

Streams não substituem automaticamente loops. Leia a intenção: transformar, selecionar ou acumular uma coleção. Quando há muitos efeitos ou regras, um loop pode ser mais claro.

## 7. Como o Spring conecta os objetos

Abra [FleetConfiguration](../../src/main/java/com/asagitech/management/fleet/configuration/FleetConfiguration.java). Ela possui:

- `@Configuration`: classe de composição de objetos.
- `@Bean`: o resultado daquele método será gerenciado pelo Spring.
- `@Profile("!base")`: essa configuração só participa quando o perfil `base` não está ativo.

O método `equipmentService` recebe `EquipmentRepository`, `AccessPolicy`, `TransactionRunner` e `Clock`, e chama o construtor de `EquipmentService`. O Spring fornece os objetos disponíveis desses tipos.

Isso é injeção de dependência: o serviço recebe seus colaboradores em vez de criá-los com `new` dentro de cada operação. O serviço continua sendo Java puro, sem `@Service`, sem importar Spring e sem buscar objetos em um contêiner global.

O Spring descobre adaptadores anotados com `@Repository` ou `@Component` e controllers com `@RestController`. O uso dessas anotações depende da responsabilidade do arquivo; consulte também [TimeConfiguration](../../src/main/java/com/asagitech/management/platform/configuration/TimeConfiguration.java), que oferece o relógio central.

Se faltar uma implementação ou houver duas candidatas sem desambiguação, a inicialização pode falhar. É um problema de composição de dependências, diferente de uma regra de negócio rejeitada durante uma requisição.

## 8. Do HTTP para um método Java

Em [EquipmentController](../../src/main/java/com/asagitech/management/fleet/adapters/in/http/EquipmentController.java), encontre `transfer`.

| Anotação | Efeito |
|---|---|
| `@RestController` | Métodos tratam HTTP e os retornos são serializados no corpo da resposta |
| `@RequestMapping` | Define o prefixo `/api/v1/catalog/equipment` |
| `@PostMapping("/{id}/transfer")` | Associa método POST e caminho à transferência |
| `@PathVariable` | Lê o ID que está na URL |
| `@RequestBody` | Converte JSON no record `Transfer` |
| `@AuthenticationPrincipal` | Fornece o JWT já autenticado |

Exemplo de corpo, supondo que o equipamento esteja na versão 3:

```json
{
  "expectedVersion": 3,
  "workFrontId": "00000000-0000-0000-0000-000000000004"
}
```

O controller pega `identity.getSubject()` e chama `service.transfer(...)`. A regra de transferência não está na anotação nem no controller. A identidade UUID de destino também precisa existir e ser autorizada; o JSON bem formado sozinho não garante sucesso.

O caminho contém `catalog` por compatibilidade de contrato. O arquivo pertence a `fleet`, que é o dono do comportamento.

## 9. Autenticação, autorização e validação são etapas diferentes

Autenticar é verificar quem enviou a requisição. [ApiSecurityConfiguration](../../src/main/java/com/asagitech/management/platform/configuration/ApiSecurityConfiguration.java) configura validação JWT e escopos, como `catalog:write`.

Autorizar no negócio é verificar se esse usuário pode atuar na frente específica. [AccessPolicy](../../src/main/java/com/asagitech/management/access/api/AccessPolicy.java) resolve o `subject` para um usuário local ativo e verifica sua participação na frente. Na transferência, a aplicação exige acesso à origem e ao destino.

Validar é verificar se a operação e os dados fazem sentido: equipamento ativo, versão atual, destino diferente da origem. Essas condições não são substituídas por um token válido.

As três verificações têm consequências observáveis. Um usuário autenticado pode receber 403 por falta de acesso. Um usuário autorizado pode receber 409 por versão desatualizada. Um campo inválido pode receber 422. Erros HTTP de autenticação ou formato também podem produzir 401 ou 400 pelo Spring. Veja o contrato exato no [guia HTTP](../api-guide.md).

## 10. Transação: o que precisa dar certo junto

Uma transferência muda a lotação e registra histórico. Persistir metade seria inconsistente. O serviço envolve a operação em `transactions.execute(...)`.

[DatabaseTransactions](../../src/main/java/com/asagitech/management/platform/configuration/DatabaseTransactions.java) implementa essa porta com `TransactionTemplate`. A propagação é `NESTED`: sem transação anterior, inicia uma transação; dentro de outra transação JDBC, usa um savepoint.

Quando a operação termina com sucesso, o limite transacional confirma o trabalho. Uma exceção de execução não tratada nesse limite provoca rollback. Um retorno de erro capturado pelo código não provoca rollback automaticamente: é preciso observar onde a exceção foi capturada e quais efeitos já ocorreram.

Esse detalhe é essencial em sincronização. O comando pode ser desfeito até um savepoint, enquanto a transação externa grava uma rejeição de negócio durável. Já uma falha técnica que escapa da operação desfaz tudo para permitir retry. Não adicione `try/catch` apenas para transformar qualquer falha em sucesso.

## 11. JDBC: transformar linhas em objetos

Leia [JdbcEquipmentRepository](../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentRepository.java). O adaptador monta SQL, envia parâmetros e converte colunas para `Equipment` ou projeções.

O fluxo conceitual é:

```text
equipmentId → consulta parametrizada → linha do PostgreSQL → Equipment
Equipment + ator + horário → comandos SQL → equipamento/lotação/histórico
```

Um placeholder SQL recebe um valor por parâmetro. Evite concatenar dados do usuário na instrução. Em consultas que escolhem entre tipos de referência, a seleção precisa ficar restrita às opções aceitas pelo adaptador.

O lock solicitado em `find(id, true)` serve à operação dentro da transação. O PostgreSQL mantém o bloqueio até a transação encerrar. Isso coordena clientes concorrentes; não basta colocar `synchronized` em Java, pois pode haver mais de uma instância do backend.

Não existe um mecanismo de dirty checking de ORM aqui. Para uma mudança chegar ao banco, algum caminho explícito precisa executar a escrita correspondente.

## 12. Versão e idempotência resolvem problemas diferentes

A versão protege contra sobrescrita: dois clientes leem versão 3; o primeiro grava e produz versão 4; o segundo precisa receber conflito se tentar aplicar outra intenção com base na 3.

Idempotência protege contra repetição: o cliente pode reenviar porque a resposta se perdeu. Na transferência, o serviço verifica se a versão e a última alteração persistida correspondem ao mesmo destino e à mesma transição. Se corresponderem ao replay aceito pelo contrato, devolve o resultado preservado.

Leia `EquipmentService.transfer` nesta ordem:

1. Inicia a transação.
2. Carrega e bloqueia o equipamento, autorizando a origem.
3. Autoriza o destino.
4. Verifica se o pedido repete a última transferência reconhecida.
5. Exige a versão atual para uma nova alteração.
6. Chama `Equipment.transfer`, que protege a transição.
7. Salva o novo estado e o histórico, com ator e horário centrais.

Não conclua que todo POST é automaticamente idempotente. O contrato varia por operação. Um lote de respostas, por exemplo, incrementa a versão mesmo quando repete valores; o protocolo offline pode deduplicar o comando pelo UUID da operação.

## 13. Exceções e resultados de erro

[BusinessException](../../src/main/java/com/asagitech/management/platform/api/BusinessException.java) carrega categoria, código e mensagem de negócio. Os códigos, como `VERSION_CONFLICT`, permitem que o cliente trate o problema sem interpretar o texto em português.

[ApiExceptionHandler](../../src/main/java/com/asagitech/management/platform/http/ApiExceptionHandler.java) traduz exceções em HTTP. Não é o lugar para alterar estado de um equipamento ou decidir uma transição.

Uma `IllegalArgumentException` indica entrada inválida em várias regras do projeto. Violações de integridade do banco também são traduzidas. Não exponha SQL ou stack traces ao cliente como explicação de negócio.

## 14. Aprender com um teste real

Abra [EquipmentTest](../../src/test/java/com/asagitech/management/fleet/domain/EquipmentTest.java). O teste `normalizesFleetAndPreservesIdentityAcrossTransfer` constrói um equipamento com UUIDs previsíveis, executa a transferência e verifica identidade, versão e preservação do estado anterior. Também demonstra conflito ao exigir uma versão antiga.

`@Test` marca o cenário. `assertEquals` compara o esperado com o observado. `assertThrows` exige que uma operação falhe com determinada exceção. O teste não inicializa Spring nem abre banco porque está verificando uma regra pura.

```powershell
.\mvnw.cmd -version
.\mvnw.cmd '-Dtest=EquipmentTest' test
```

Execute os comandos na raiz com um JDK 25 configurado. Para todo o conjunto, use `test` para os testes Surefire e `verify` para incluir as integrações Failsafe. Os testes de integração existentes usam PostgreSQL e Kafka temporários; confira [validação](../validation.md) para o ambiente realmente empregado.

## 15. Exercícios guiados

1. Acompanhe a transferência e explique por que o controller não recebe `actorId` no JSON.
2. Execute `EquipmentTest` e localize a regra que normaliza a frota.
3. Antes de mudar produção, acrescente um teste de domínio que transfere para a mesma frente e confirme a rejeição já existente. Esse é um exercício de caracterização; não invente um RED para um comportamento que já funciona.
4. Escolha uma mudança real de comportamento, escreva primeiro o cenário que ainda falha, confirme a falha de negócio e só então implemente. Uma falha de compilação ou de ambiente não prova o cenário.
5. Localize no adaptador a gravação da lotação e explique por que o teste puro não demonstra rollback SQL. Para isso, é necessário um teste com PostgreSQL.

Você está pronto para o [guia 02](02-domain-and-architecture.md) quando consegue separar: entrada HTTP, coordenação da aplicação, regra do equipamento e detalhe de persistência.
