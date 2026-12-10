# 04 — Checklist: explicar o código arquivo por arquivo

Este percurso aprofunda os arquivos de checklist abertos na IDE. Leia com [domínio e arquitetura](02-domain-and-architecture.md) e as páginas de [modelo](../database/entities/checklist-model.md), [versão](../database/entities/checklist-version.md), [grupo](../database/entities/checklist-group.md) e [item](../database/entities/checklist-item.md).

## 1. Visão do fluxo

```mermaid
flowchart TD
  P[POST ChecklistController] --> S[ChecklistService]
  S --> D[ChecklistVersion valida e publica]
  S --> R[ChecklistRepository]
  J[JdbcChecklistRepository] -. implementa .-> R
  J --> DB[(modelo / versão / grupo / item)]
  G[GET ChecklistQueryController] --> Q[ChecklistQueries]
  K[JdbcChecklistQueries] -. implementa .-> Q
  K --> DB
```

Publicar é uma escrita que preserva uma versão. Consultar é uma leitura de conteúdo elegível para um equipamento. Os dois controllers existem porque as responsabilidades e os contratos diferem, não porque seja necessário duplicar regras de publicação.

## 2. ChecklistController.java — receber uma intenção de publicação

[Abrir arquivo](../../src/main/java/com/asagitech/management/checklists/adapters/in/http/ChecklistController.java).

`@RestController` registra o adaptador HTTP. `@Profile("!base")` impede seu registro no perfil de inicialização mínima. `@RequestMapping("/api/v1/catalog")` define a base de compatibilidade. `@PostMapping("/checklists")` completa a rota de publicação.

O construtor recebe `ChecklistService`; o campo `private final` mantém a referência do colaborador. Não há SQL nem criação de conexão dentro do controller.

O método recebe dois objetos com origens diferentes:

| Parâmetro | Origem | Finalidade |
|---|---|---|
| Jwt identity | Autenticação do servidor | Obter subject do ator |
| ChecklistPublication.Checklist value | JSON do cliente | Propor modelo, versão, grupos e itens |

`checklists.publish(identity.getSubject(), value)` passa identidade e intenção ao caso de uso. Não recebe `actorId` livre do corpo. O retorno é `void`: a operação bem-sucedida não promete uma representação completa no corpo da resposta.

A anotação `@Operation` documenta, mas não executa autorização. O escopo é aplicado pela configuração de segurança; o usuário ativo é revalidado no caso de uso.

## 3. ChecklistPublication.java — forma do comando

[Abrir arquivo](../../src/main/java/com/asagitech/management/checklists/application/ChecklistPublication.java).

Os records representam a árvore enviada pelo cliente: checklist contém grupos, que contêm itens. IDs distinguem identidades; flags definem comportamento futuro de resposta. `modelId` e `versionId` não são o mesmo conceito.

O fato de o Java desserializar o JSON para um record não comprova que o conteúdo é publicável. Listas vazias, códigos repetidos e conteúdo incompatível precisam ser rejeitados pelas regras seguintes.

Na leitura da entrada, acompanhe cada campo até a coluna de destino. `categoryId` fica no modelo; `number` da versão é calculado no servidor; posição no array vira `ordem`. O cliente não escolhe livremente o próximo número de publicação.

## 4. ChecklistService.java — coordenar e validar a estrutura

[Abrir arquivo](../../src/main/java/com/asagitech/management/checklists/application/ChecklistService.java).

O serviço recebe três fronteiras: persistência (`ChecklistRepository`), transação (`TransactionRunner`) e autorização (`AccessPolicy`).

O método `publish`:

1. Executa `access.actor(subject)` para exigir identidade local ativa.
2. Recusa grupos ausentes/vazios ou acima do limite.
3. Cria `ChecklistVersion` com o ID proposto.
4. Percorre cada grupo e verifica itens ausentes/nulos.
5. Converte o comando para os tipos do domínio.
6. Publica a estrutura no domínio e coordena a gravação transacional pelo repositório.

Converter não é apenas trocar o nome da classe: o serviço entrega à persistência uma estrutura que já passou pelas regras de publicação. O domínio permanece sem import de HTTP/JDBC.

O limite de uma tabela não determina onde começa ou termina essa validação. Uma repetição de código entre itens de dois grupos só é percebida avaliando a versão inteira.

## 5. ChecklistVersion.java — invariantes e identidade de conteúdo

[Abrir arquivo](../../src/main/java/com/asagitech/management/checklists/domain/ChecklistVersion.java).

### 5.1 Estado interno

O objeto mantém `id`, lista de grupos e flag `published`. A lista interna permite construir a versão enquanto válida. `groups()` entrega cópia não modificável. O construtor de Group também copia sua lista de itens, evitando edição externa que contorne as operações.

O flag em memória e o estado `situacao` no banco não são literalmente a mesma variável. O domínio protege seu objeto; o repositório precisa respeitar a sequência SQL e os triggers do banco.

### 5.2 addGroup

Recusa alteração depois de publicado, grupo inválido ou quantidade de itens inadequada. Valida texto e limite do código. O método acrescenta o grupo quando as condições locais são atendidas; as condições globais são conferidas em `publish`.

### 5.3 publish

Os conjuntos `HashSet` têm funções diferentes:

```java
var codes = new HashSet<String>();
var ids = new HashSet<UUID>();
```

`codes` permite detectar código repetido na versão. `ids` detecta IDs repetidos de grupos/itens no conteúdo. `!set.add(valor)` indica que o elemento já estava presente. Depois das verificações, `published = true` impede novas mutações por esse fluxo.

Isso é comportamento de domínio: o objeto protege a transição, não oferece apenas getters/setters.

### 5.4 publicationFingerprint

O método monta campos em ordem com cabeçalho, IDs, nome, títulos, perguntas e flags. `CanonicalManifest` produz serialização sem ambiguidade de separadores e calcula hash. O fingerprint é usado para comparação de replay do comando, não como certificado digital.

Trocar ordem dos grupos/itens muda conteúdo relevante. Reutilizar apenas o UUID não basta para afirmar que duas publicações são equivalentes.

## 6. ChecklistRepository.java — o que a aplicação pede da persistência

[Abrir arquivo](../../src/main/java/com/asagitech/management/checklists/application/ChecklistRepository.java).

A porta define a operação de armazenar a publicação. Não contém conexão, SQL ou anotação de entidade JPA. O serviço depende do contrato; a composição Spring entrega a implementação concreta.

Essa interface fica em `application` porque é usada pelo próprio módulo. Não é autorização para outros módulos escreverem diretamente o formulário.

## 7. JdbcChecklistRepository.java — ordem das gravações

[Abrir arquivo](../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistRepository.java).

Leia `store` nesta ordem:

| Bloco | O que realiza | Por que a ordem importa |
|---|---|---|
| fingerprint | Identifica conteúdo proposto | Replay deve comparar conteúdo, não só ID |
| INSERT de modelo com conflito ignorado | Garante existência da identidade | Não significa que qualquer conteúdo do modelo é aceito |
| SELECT FOR UPDATE do modelo | Serializa publicação e lê nome/categoria | Evita calcular próximo número fora da disputa protegida |
| Comparação do modelo | Preserva nome/categoria existentes | Reutilização incompatível recebe conflito |
| Busca da versão por ID | Detecta replay | Mesmo fingerprint retorna sem nova escrita |
| INSERT de versão DRAFT | Atribui próximo número | Banco exige início em rascunho |
| INSERTs de grupo/item | Materializa a estrutura | Não tentar inserir filhos depois de publicação imutável |
| Arquivar publicação anterior | Retira a publicação corrente anterior | Preserva sua identidade e conteúdo |
| Publicar a nova versão | Finaliza o estado da versão | Índice limita uma corrente por modelo |

`groupOrder` e `itemOrder` traduzem a ordem dos arrays para posições SQL. Os valores entram em `.params(...)`; não são colados como texto arbitrário na consulta.

Todos esses passos dependem da transação coordenada pelo caso de uso. Uma falha de item não deve confirmar apenas o novo modelo ou metade da publicação.

## 8. ChecklistQueryController.java — leitura tipada para o frontend

[Abrir arquivo](../../src/main/java/com/asagitech/management/checklists/adapters/in/http/ChecklistQueryController.java).

O construtor recebe `ChecklistQueries` e o ObjectMapper configurado. O primeiro consulta; o segundo converte a projeção interna para os records externos.

Trecho real:

```java
return queries.checklists(identity.getSubject(), id).stream()
    .map(row -> json.convertValue(row, Summary.class))
    .toList();
```

| Parte | Como ler |
|---|---|
| queries.checklists | Executar a consulta autorizada para esse equipamento |
| stream | Percorrer a coleção de resultados |
| row | Uma projeção retornada pela consulta |
| convertValue | Converter campos para a representação de saída |
| Summary.class | Tipo que o contrato HTTP promete |
| toList | Materializar a lista de respostas |

O segundo GET recebe também o ID da versão e devolve Details. `version` no caminho é UUID de versão, não um inteiro de concorrência de revisão.

O mapper não autoriza o usuário e não cria uma publicação. Se aliases SQL mudarem sem atualizar o DTO, há risco de contrato; por isso testes HTTP/OpenAPI fazem parte da verificação.

## 9. ChecklistQueries, JdbcChecklistQueries e ChecklistResponses

[Contrato](../../src/main/java/com/asagitech/management/checklists/application/ChecklistQueries.java) · [SQL](../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistQueries.java) · [DTOs](../../src/main/java/com/asagitech/management/checklists/adapters/in/http/ChecklistResponses.java).

O adaptador obtém contexto do equipamento por Frota, exige acesso e seleciona publicações compatíveis com categoria/atividade do equipamento. O detalhe localiza a versão entre as elegíveis e acrescenta perguntas ordenadas por grupo/item.

Summary descreve a lista; Details inclui itens; Item contém descrição e flags. São respostas para a tela, não comandos de atualização de uma publicação.

## 10. ChecklistDefinition e JdbcChecklistDefinition

[Contrato interno](../../src/main/java/com/asagitech/management/checklists/api/ChecklistDefinition.java) · [Implementação](../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistDefinition.java).

Execução usa essa API Java para conferir elegibilidade e carregar regras. Não chama o controller de consulta. Ler regras de uma revisão antiga é diferente de escolher uma nova publicação para equipamento ativo: versões arquivadas continuam pertencendo ao conteúdo histórico.

## 11. ChecklistConfiguration.java

[Abrir arquivo](../../src/main/java/com/asagitech/management/checklists/configuration/ChecklistConfiguration.java).

A configuração monta o serviço com a porta concreta, autorização e transação. Ela responde “qual objeto será usado?”, não “o item admite NA?”. Regra de formulário no método @Bean criaria uma segunda localização de negócio sem benefício.

## 12. Migrations, testes e perguntas de revisão

V2 cria a estrutura e proteções de conteúdo; V7 exige início em rascunho; V11 acrescenta a identidade de publicação usada em replay. Consulte as páginas por entidade para as referências completas.

Em `ChecklistVersionTest`, encontre regras de publicação em Java. Em `ServiceOrderApiIT`, comece por `publishesNextChecklistVersionAndReplaysIdenticalPublication` e `savesRevisionAnswersAndRejectsWrongChecklistItem`. São evidências relacionadas a publicação/uso, não prova universal de toda possível entrada.

Responda com a IDE:

1. Onde um código repetido entre grupos é detectado?
2. Por que a versão é inserida DRAFT antes dos filhos?
3. Qual operação mantém pergunta antiga e qual seleciona publicação corrente?
4. Qual a diferença entre fingerprint, versionId e número de publicação?
5. O que seria perdido se o GET aceitasse alterar flags?

Esta é documentação de leitura. Comandos e resultados anteriores estão em [validation.md](../validation.md); não houve execução nova de testes para produzir esta página.
