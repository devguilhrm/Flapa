# 03 — Mapa da codebase e caminho de execução

Este guia conecta os arquivos às fases do sistema. Use-o com a IDE aberta: comece pelo ponto de entrada da operação e siga as chamadas. Os conceitos necessários estão nos guias [01](01-java-and-spring.md) e [02](02-domain-and-architecture.md).

O [inventário completo](../project-structure.md) lista cada arquivo Java, recursos, testes e documentação. Aqui a prioridade é explicar como essas peças colaboram, em vez de apenas repetir seus nomes.

## 1. O que há na raiz

| Caminho | Para que serve | Quando abrir |
|---|---|---|
| [README.md](../../README.md) | Entrada do projeto, requisitos e execução | Ao preparar o ambiente |
| [pom.xml](../../pom.xml) | Java, bibliotecas e plugins de build | Ao investigar dependência, compilação ou ciclo de testes |
| [mvnw.cmd](../../mvnw.cmd) e [mvnw](../../mvnw) | Maven Wrapper para Windows e sistemas POSIX | Ao executar o build sem depender do Maven global |
| [.mvn/wrapper/maven-wrapper.properties](../../.mvn/wrapper/maven-wrapper.properties) | Distribuição Maven utilizada pelo Wrapper | Ao verificar a versão do build |
| [AGENTS.md](../../AGENTS.md) | Regras de desenvolvimento, arquitetura e TDD | Antes de alterar o projeto |
| [.env.example](../../.env.example) | Exemplo das variáveis do ambiente | Ao configurar execução completa; não é carregado automaticamente |
| [.gitignore](../../.gitignore) | Arquivos locais que não devem ser versionados | Ao revisar artefatos, logs ou segredos |
| [.gitattributes](../../.gitattributes) | Convenções de arquivos no Git | Ao investigar diferenças de formato/fim de linha |
| [PROJECT-STATUS.md](../../PROJECT-STATUS.md) | Estado e limites conhecidos | Ao avaliar o que ainda depende de trabalho externo |
| [HELP.md](../../HELP.md) | Apoio de navegação do projeto | Para referências complementares |

`src/main/java` contém o código produtivo. `src/main/resources` contém configuração e migrations. `src/test/java` contém testes. `target` é saída gerada pelo Maven: classes compiladas, relatórios, JAR e artefatos temporários. Não edite `target` para corrigir a aplicação.

O repositório usa um projeto Maven e um executável. Seus módulos de negócio são pacotes, não subprojetos Maven ou serviços implantados separadamente.

## 2. Mapa dos pacotes

Todos os caminhos Java abaixo começam em `src/main/java/com/asagitech/management`.

```text
management/
  ManagementApplication.java
  access/             identidade e autorização contextual
  fleet/              equipamento, lotação e referências
  checklists/         definição e publicação de formulários
  serviceorders/      execução da inspeção por ordem e revisão
  nonconformities/    correção e verificação de problemas
  scheduling/         reserva e atendimento por ID
  documents/          documento da revisão confirmada
  synchronization/    operações offline e recibos
  notifications/      outbox, Kafka, inbox e leitura
  analytics/          indicadores sobre fatos persistidos
  platform/           contratos técnicos e configuração transversal
```

Dentro de um módulo, procure primeiro `adapters/in/http` para a rota, depois `application` para o fluxo, `domain` para as regras e `adapters/out/persistence` para o SQL. `configuration` monta os objetos. `api` é a superfície Java que outros módulos podem consumir.

Nem todo módulo possui todas as pastas. Consultas e cadastros simples não ganham um domínio artificial. Os adaptadores HTTP técnicos de `platform` ficam atualmente em `platform/http`.

## 3. O que acontece ao iniciar

1. O processo entra em [ManagementApplication.main](../../src/main/java/com/asagitech/management/ManagementApplication.java).
2. Spring Boot prepara seu contexto: lê propriedades, considera perfis e descobre componentes no pacote raiz e abaixo dele.
3. No modo completo, configura o DataSource PostgreSQL; Flyway aplica as migrations pendentes. Sem o schema esperado, os fluxos JDBC não estão prontos para atender normalmente.
4. Classes de configuração fornecem os serviços de aplicação e suas dependências. Por exemplo, [OrderConfiguration](../../src/main/java/com/asagitech/management/serviceorders/configuration/OrderConfiguration.java) conecta ordens, revisões, evidências e conclusão.
5. A configuração de segurança instala os filtros que protegem as rotas. O servidor HTTP passa a encaminhar requisições aos controllers.
6. Se notificações estiverem habilitadas, a configuração ativa também o publicador agendado e o consumo Kafka.

Esses passos descrevem as responsabilidades da inicialização, não uma sequência para chamar manualmente métodos `@Bean`. O Spring resolve dependências e condições de configuração.

### Dois modos de execução

O perfil `base` permite conferir o processo HTTP sem habilitar os fluxos de negócio. [application-base.properties](../../src/main/resources/application-base.properties) exclui a configuração automática de DataSource e a de usuário padrão. Beans de negócio usam `@Profile("!base")`.

```powershell
.\mvnw.cmd -version
.\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=base'
```

Nesse modo, `GET /api/v1/health` demonstra disponibilidade do processo. Não demonstra conexão com PostgreSQL, Kafka ou provedor de identidade.

No modo completo, configure PostgreSQL e JWT conforme o [README](../../README.md) e o [guia de operação](../operations.md). `application.properties` usa:

| Variável | Finalidade |
|---|---|
| `BANCO_URL` | URL JDBC PostgreSQL |
| `BANCO_USUARIO` | Usuário de conexão |
| `BANCO_SENHA` | Senha fornecida pelo ambiente |
| `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI` | Emissor confiável de JWT, configurado no ambiente |
| `KAFKA_SERVIDORES` | Endereço dos brokers |
| `NOTIFICATIONS_ENABLED` | Ativa o processamento assíncrono; padrão false |
| `API_DOCS_ENABLED` | Disponibiliza OpenAPI/Swagger; padrão true |

Não é necessário Kafka disponível para confirmar uma ordem: o evento é persistido na outbox. Com o processamento desabilitado ou indisponível, ele aguarda publicação. Isso não significa que as notificações já tenham chegado aos destinatários.

## 4. Anatomia de uma requisição

```mermaid
sequenceDiagram
  participant C as Cliente
  participant S as Segurança HTTP
  participant H as EquipmentController
  participant A as EquipmentService
  participant D as Equipment
  participant P as JdbcEquipmentRepository
  participant B as PostgreSQL
  C->>S: POST transferência + Bearer + versão-base
  S->>H: JWT válido e escopo aceito
  H->>A: transfer(subject, id, versão, destino)
  A->>P: carregar e bloquear dentro da transação
  P->>B: SELECT com lock
  B-->>A: equipamento atual
  Note over A: Autoriza origem/destino, reconhece replay e exige versão
  A->>D: transfer(destino)
  D-->>A: próximo estado válido
  A->>P: salvar estado e histórico
  P->>B: escritas na mesma transação
  Note over A,B: Commit antes do retorno de sucesso
  A-->>H: resultado
  H-->>C: JSON
```

O diagrama resume a transferência; as consultas de autorização também passam por suas portas e adaptadores. Se uma regra lançar exceção, o limite transacional desfaz as escritas daquela operação. [ApiExceptionHandler](../../src/main/java/com/asagitech/management/platform/http/ApiExceptionHandler.java) traduz as falhas de negócio e integridade em respostas HTTP. Autenticação e formato da requisição também têm erros tratados pelo framework.

Use o mesmo roteiro para estudar qualquer endpoint: rota → argumentos → caso de uso → autorização → domínio → persistência → efeitos → resposta.

## 5. Fase de acesso e preparação

Antes da primeira ordem, precisam existir usuário local, frente, vínculo do usuário à frente, referências de frota, equipamento e checklist publicado. Os cadastros de classificação serão necessários para selar respostas não conformes.

| Arquivo | Operações que deve acompanhar | Papel no fluxo |
|---|---|---|
| [AccessCatalogController](../../src/main/java/com/asagitech/management/access/adapters/in/http/AccessCatalogController.java) | `user`, `front`, `grant` | Recebe o provisionamento inicial por HTTP |
| [AccessAdministration](../../src/main/java/com/asagitech/management/access/application/AccessAdministration.java) | Criar usuário/frente e associar | Contrato interno de administração |
| [JdbcAccessAdministration](../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessAdministration.java) | Implementações desses comandos | Escreve as tabelas de Acesso |
| [AccessQueryController](../../src/main/java/com/asagitech/management/access/adapters/in/http/AccessQueryController.java) | `fronts`, `users` | Consulta frentes e possíveis responsáveis |
| [JdbcAccessDirectory](../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessDirectory.java) | `workFronts`, `users` | Projeções autorizadas de consulta |
| [AccessPolicy](../../src/main/java/com/asagitech/management/access/api/AccessPolicy.java) | `actor`, `requireWorkFront` | Contrato de autorização consumido pelos fluxos |
| [JdbcAccessPolicy](../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessPolicy.java) | Resolver ator e conferir frente | Consulta identidade ativa e participação |

O JWT identifica o `sub` externo; o usuário local possui seu próprio UUID. Não substitua um pelo outro. O token também precisa dos escopos adequados à rota.

Existe uma exceção deliberada de bootstrap: um administrador com JWT externo válido e `catalog:write` pode criar as primeiras identidades/frentes/vínculos sem já ter um usuário local provisionado. Isso evita uma dependência circular. Não é permissão para executar ordens sem usuário ativo e acesso contextual. O limite está registrado no [context-map](../context-map.md).

## 6. Fase de frota: do cadastro à transferência

O catálogo de Frota cadastra fabricante, categoria e modelo. Equipamento referencia modelo; fabricante e categoria não precisam ser copiados em todos os registros. A frente corrente deriva da lotação aberta.

Comece em [FleetCatalogController](../../src/main/java/com/asagitech/management/fleet/adapters/in/http/FleetCatalogController.java). Os cadastros simples seguem os comandos JDBC; a criação de equipamento passa por [EquipmentService](../../src/main/java/com/asagitech/management/fleet/application/EquipmentService.java).

Depois acompanhe [EquipmentController](../../src/main/java/com/asagitech/management/fleet/adapters/in/http/EquipmentController.java):

| Intenção | Método da aplicação | Regra/efeito principal |
|---|---|---|
| Criar | `create` | Identidade, normalização, frente autorizada e replay compatível |
| Consultar | `get` | Encontra o equipamento e autoriza sua frente corrente |
| Editar | `edit` | Versão, equipamento ativo e registro da alteração |
| Transferir | `transfer` | Acesso nas duas frentes, versão e nova lotação |
| Baixar | `deactivate` | Motivo, versão, inativação e histórico |
| Ver alterações | `audit` | Consulta a trilha auditada do equipamento |
| Ver lotações | `history` | Retorna apenas as lotações de frentes autorizadas |
| Consultar referências | `references` | Tipos permitidos e paginação |

Os nomes HTTP de histórico merecem atenção: `/history` chama `audit`; `/allocations` chama `history`. Leia o mapeamento do controller, não apenas o nome do método.

[Equipment](../../src/main/java/com/asagitech/management/fleet/domain/Equipment.java) protege as transições em memória. [JdbcEquipmentRepository](../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentRepository.java) persiste equipamento, lotação e histórico. [EquipmentAccess](../../src/main/java/com/asagitech/management/fleet/api/EquipmentAccess.java) oferece snapshots e locks para outros módulos.

A baixa impede novas ordens/reservas. Ela preserva a referência histórica e não deve ser interpretada como cancelamento automático de todo serviço existente. Uma transferência também não altera a frente histórica das ordens já abertas.

## 7. Fase de checklist: publicar antes de executar

[ChecklistController](../../src/main/java/com/asagitech/management/checklists/adapters/in/http/ChecklistController.java) recebe o formulário completo de publicação. [ChecklistPublication](../../src/main/java/com/asagitech/management/checklists/application/ChecklistPublication.java) agrupa os dados desse comando. [ChecklistService.publish](../../src/main/java/com/asagitech/management/checklists/application/ChecklistService.java) valida o ator e constrói o modelo de domínio.

Em [ChecklistVersion](../../src/main/java/com/asagitech/management/checklists/domain/ChecklistVersion.java), leia:

1. `addGroup`: verifica a estrutura e impede acrescentar grupos depois de publicar.
2. `publish`: exige grupos/itens válidos e verifica identidades/códigos repetidos.
3. `publicationFingerprint`: representa o conteúdo ordenado para reconhecer o comando repetido.
4. `groups`: devolve uma coleção protegida contra alteração externa.

[JdbcChecklistRepository.store](../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistRepository.java) executa a publicação dentro da transação da aplicação. Bloqueia o modelo, atribui número à nova versão, persiste perguntas/regras, arquiva a publicação anterior e publica a nova. Mesmo UUID de versão com fingerprint compatível recupera o resultado; outro conteúdo conflita.

Modelo de checklist é o formulário ao longo de suas publicações. Versão de checklist é o conteúdo específico. A revisão de execução referencia essa versão específica. Arquivar uma publicação antiga não apaga suas perguntas nem muda revisões antigas.

[ChecklistDefinition](../../src/main/java/com/asagitech/management/checklists/api/ChecklistDefinition.java) é a leitura operacional usada por Execução: `eligible` verifica se a versão publicada é compatível; `items` fornece as regras dos itens, inclusive para revisões históricas. As consultas HTTP para escolher formulários estão em [ChecklistQueryController](../../src/main/java/com/asagitech/management/checklists/adapters/in/http/ChecklistQueryController.java).

## 8. Fase de execução: ordem, revisão e respostas

### Abrir a ordem

[OrderController](../../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/OrderController.java) chama [OrderService](../../src/main/java/com/asagitech/management/serviceorders/application/OrderService.java). `create` resolve o ator, bloqueia o equipamento por contrato de Frota, exige equipamento ativo e autoriza a frente. Cria a ordem com UUID estável, frente histórica, autor, horário, status `OPEN` e versão 1.

O mesmo UUID pode recuperar a criação anterior quando ator/equipamento correspondem ao contrato. Conteúdo incompatível conflita. A escrita registra auditoria e evento durável na mesma transação. `get`, `list` e `history` verificam acesso. `cancel` usa o domínio [ServiceOrder](../../src/main/java/com/asagitech/management/serviceorders/domain/ServiceOrder.java) e uma escrita condicional por versão.

### Criar a revisão

[RevisionController](../../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/RevisionController.java) delega a [RevisionService](../../src/main/java/com/asagitech/management/serviceorders/application/RevisionService.java). `create` autoriza a ordem e cria o rascunho usando checklist publicado elegível. A persistência também garante no máximo um rascunho por ordem.

Existem números diferentes: a identidade da ordem é estável; revisões representam conteúdos sucessivos; a versão de concorrência da revisão aumenta com mudanças naquele rascunho. A versão de concorrência não é o número de publicação do checklist.

### Responder em lote

`RevisionService.save` bloqueia o contexto, autoriza e chama [Revision.validateAnswers](../../src/main/java/com/asagitech/management/serviceorders/domain/Revision.java). A validação percorre todo o lote antes da gravação: versão-base, rascunho editável, pertencimento dos itens, duplicação, condição e regras de não aplicável.

[JdbcRevisionRepository](../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java) salva as respostas e incrementa a versão uma vez por lote. Um item inválido precisa impedir o lote inteiro. Itens não enviados não são removidos.

`get` fornece o estado; `content` fornece perguntas e detalhes preservados. `pending` usa [ChecklistCompletion](../../src/main/java/com/asagitech/management/serviceorders/domain/ChecklistCompletion.java) para calcular impeditivos de forma determinística: resposta necessária, observação, evidência e condições aplicáveis. Preencher um campo no aplicativo não equivale a ter uma resposta central persistida.

## 9. Fase de evidência: guardar os bytes

[EvidenceController](../../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/EvidenceController.java) recebe multipart e chama [EvidenceService](../../src/main/java/com/asagitech/management/serviceorders/application/EvidenceService.java).

O serviço verifica PNG/JPEG por decodificação, limite de 10 MB e 25 megapixels. Não confia apenas no MIME informado pelo cliente. [Evidence](../../src/main/java/com/asagitech/management/serviceorders/domain/Evidence.java) preserva identidade, alvo e bytes, calcula SHA-256 e faz cópias defensivas.

No fluxo de upload, a revisão é bloqueada e autorizada. A evidência precisa corresponder à resposta/item daquela revisão. Uma nova evidência exige rascunho editável e incrementa sua versão. O replay de mesmo ID, revisão, item e bytes recupera o resultado previsto sem duplicar arquivo.

Os bytes ficam em `bytea` no PostgreSQL e participam da transação. Não há object storage implementado aqui. Download revalida acesso pela frente histórica; conhecer o UUID do arquivo não é autorização para baixá-lo.

## 10. Fase de conclusão: selar, confirmar, documentar e retificar

### Selar

[CompletionController](../../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/CompletionController.java) recebe versão-base e classificações. [CompletionService.seal](../../src/main/java/com/asagitech/management/serviceorders/application/CompletionService.java) bloqueia a revisão, autoriza, reconhece o replay permitido e exige ausência de pendências. Toda resposta não conforme precisa de classificação válida.

[JdbcCompletionRepository.seal](../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java) constrói o manifesto determinístico, chama o contrato proprietário para abrir/vincular NC, sela a revisão, preserva hash/ator/horário e grava evento. Uma falha precisa desfazer revisão, NC, histórico e outbox juntos.

### Confirmar

`CompletionService.confirm` exige hash igual ao manifesto selado e intenção preenchida. A confirmação é persistida por revisão e ator de forma idempotente. O enum de `Revision` possui `DRAFT` e `SEALED`: confirmação é um fato relacionado, não um terceiro estado desse enum.

### Gerar o PDF

[ReportController](../../src/main/java/com/asagitech/management/documents/adapters/in/http/ReportController.java) chama [ReportService](../../src/main/java/com/asagitech/management/documents/application/ReportService.java). `generate` consulta a fonte pelo contrato [DocumentSource](../../src/main/java/com/asagitech/management/serviceorders/api/DocumentSource.java), autoriza a frente histórica, exige confirmação e procura um relatório já existente da revisão/template.

Se ainda não existe, [PdfReportRenderer](../../src/main/java/com/asagitech/management/documents/adapters/out/pdf/PdfReportRenderer.java) renderiza o manifesto com PDFBox. O serviço calcula o hash dos bytes e [JdbcReportRepository](../../src/main/java/com/asagitech/management/documents/adapters/out/persistence/JdbcReportRepository.java) preserva a emissão única. Não há uma transação longa envolvendo todo o trabalho de renderização; a unicidade no banco resolve a disputa de gravação. `download` autoriza novamente antes de retornar o documento.

### Retificar

`RevisionService.rectify` exige a última revisão selada e um motivo. A persistência cria nova revisão em rascunho, aponta para a origem e copia o conteúdo necessário com novas identidades de filhos. A revisão anterior e seu documento continuam preservados. A nova revisão percorre resposta, selagem e confirmação próprias.

## 11. Fase de tratamento da não conformidade

A selagem chama [NonconformityRegistration](../../src/main/java/com/asagitech/management/nonconformities/api/NonconformityRegistration.java). Seu adaptador abre ou vincula a NC usando a identidade da classificação; uma retificação não pode reaproveitar arbitrariamente uma NC de outra origem.

[TreatmentController](../../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/TreatmentController.java) expõe consulta, atribuição, submissão e decisão. [TreatmentService](../../src/main/java/com/asagitech/management/nonconformities/application/TreatmentService.java) coordena autorização, versão, lock, domínio e persistência.

| Operação | O que acontece |
|---|---|
| `assign` | Define responsável autorizado e prazo, respeitando o estado atual |
| `submit` | O responsável registra descrição e início da intervenção; cria o ciclo submetido e aguarda verificação |
| `review` com aprovação | Outro usuário decide sobre o ciclo corrente e encerra a NC |
| `review` com reprovação | Encerra o ciclo reprovado e permite nova tentativa, preservando a decisão |

Leia [Nonconformity](../../src/main/java/com/asagitech/management/nonconformities/domain/Nonconformity.java), [TreatmentCycle](../../src/main/java/com/asagitech/management/nonconformities/domain/TreatmentCycle.java) e [TreatmentState](../../src/main/java/com/asagitech/management/nonconformities/domain/TreatmentState.java). O ciclo tem identidade própria: não é seguro aprovar apenas pelo ID da NC sem conferir o ciclo corrente.

[JdbcTreatmentRepository](../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java) preserva ações, decisão, histórico e evento. A submissão congela o conteúdo daquela tentativa. O contrato atual não oferece um editor separado de intervenção em andamento nem upload específico de foto da correção. Não confunda os requisitos expandidos do produto com endpoints já existentes.

## 12. Fase de agenda

[ScheduleController](../../src/main/java/com/asagitech/management/scheduling/adapters/in/http/ScheduleController.java) chama [ScheduleService](../../src/main/java/com/asagitech/management/scheduling/application/ScheduleService.java). A reserva tem UUID, equipamento, responsável, frente histórica, intervalo e versão.

[Reservation](../../src/main/java/com/asagitech/management/scheduling/domain/Reservation.java) protege cancelamento e atendimento. [JdbcScheduleRepository](../../src/main/java/com/asagitech/management/scheduling/adapters/out/persistence/JdbcScheduleRepository.java) aplica os locks e as escritas. O PostgreSQL recusa intervalos conflitantes para o mesmo equipamento.

Para atender, o serviço usa [OrderScheduling.requireExecuted](../../src/main/java/com/asagitech/management/serviceorders/api/OrderScheduling.java): a ordem deve corresponder ao equipamento e à frente histórica, estar aberta e possuir revisão selada. O vínculo é por ID da programação, não apenas por data. Duas reservas no mesmo dia continuam sendo fatos distintos.

## 13. Fase de sincronização offline

O servidor implementa o protocolo e os recibos centrais. Persistência local, fila e recuperação após reinício do APK precisam existir no aplicativo, que não faz parte desta codebase.

[SyncController](../../src/main/java/com/asagitech/management/synchronization/adapters/in/http/SyncController.java) recebe `deviceId`, `operationId`, `dependsOn`, `type` e `payload`. Ele normaliza a representação JSON para o contrato. [SyncService](../../src/main/java/com/asagitech/management/synchronization/application/SyncService.java) coordena:

1. Validar usuário ativo e propriedade do dispositivo, sob lock.
2. Calcular/verificar o hash pelo [OperationCodec](../../src/main/java/com/asagitech/management/synchronization/application/OperationCodec.java).
3. Recuperar recibo anterior se a chave/corpo corresponderem; em resultado aplicado, revalidar acesso ao agregado.
4. Exigir dependência aplicada quando `dependsOn` foi informado.
5. Executar o comando dentro de savepoint.
6. Persistir recibo terminal e conteúdo recebido na transação externa.
7. Retornar o ACK somente depois que o limite transacional central confirmar.

[OfflineOperation](../../src/main/java/com/asagitech/management/synchronization/domain/OfflineOperation.java) recusa reutilização com outro hash e dependência pendente. [JdbcSyncStore](../../src/main/java/com/asagitech/management/synchronization/adapters/out/persistence/JdbcSyncStore.java) mantém dispositivos e recibos, sem executar negócio de ordem.

[OrderOperationAdapter](../../src/main/java/com/asagitech/management/serviceorders/adapters/in/operations/OrderOperationAdapter.java) traduz sete tipos para os mesmos casos de uso online: abrir/cancelar ordem; criar/retificar revisão; salvar respostas; selar; confirmar. Fotos usam o upload multipart próprio, não um oitavo comando implícito.

O recibo pode ser `APPLIED`, `CONFLICT` ou `REJECTED`. HTTP 200 não garante aplicação: o cliente deve ler `state` e decodificar `result`, que é uma string JSON. Falta de permissão, dependência pendente e falha técnica não produzem um ACK terminal de sucesso. Uma falha técnica permite retry; uma rejeição de negócio pode ser persistida após desfazer o comando.

## 14. Fase de notificações: depois do commit

```text
caso de uso → evento_saida → publicador → Kafka → consumidor/inbox → notificacao
```

[JdbcEventOutbox.append](../../src/main/java/com/asagitech/management/platform/adapters/out/persistence/JdbcEventOutbox.java) grava o evento na transação do negócio. [NotificationPublisher.publishPending](../../src/main/java/com/asagitech/management/notifications/adapters/out/kafka/NotificationPublisher.java) publica as pendências e preserva retry.

O publicador seleciona eventos pendentes respeitando ordem por agregado. Só marca publicação após a confirmação do envio. Se o envio funcionou, mas a confirmação no banco falhou, pode enviar outra vez. Por isso o consumidor precisa deduplicar; a configuração idempotente do produtor Kafka não substitui a inbox.

[NotificationListener](../../src/main/java/com/asagitech/management/notifications/adapters/in/kafka/NotificationListener.java) recebe o envelope e chama o processamento. [JdbcNotificationInbox](../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationInbox.java) registra o evento processado e as notificações dos destinatários na mesma transação. Unicidades impedem duplicação no replay.

[NotificationConfiguration](../../src/main/java/com/asagitech/management/notifications/configuration/NotificationConfiguration.java) configura retry e encaminhamento ao tópico de mensagens problemáticas, o DLT. A entrega HTTP de notificações e a marcação de leitura respeitam destinatário e acesso à frente. Isso não comprova entrega de push a um celular: não há provedor push implementado aqui.

## 15. Fase de indicadores

[DashboardController](../../src/main/java/com/asagitech/management/analytics/adapters/in/http/DashboardController.java) chama [JdbcDashboardQuery.calculate](../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcDashboardQuery.java). A consulta usa transação de leitura com snapshot `REPEATABLE_READ`, autoriza a frente, valida a janela e calcula projeções sobre fatos persistidos.

Os resultados informam versão de fórmula e instante de apuração. Fotos e ações não podem multiplicar contagens; retificações não devem virar ordens novas; razões sem denominador retornam `null`. MTBF e MTTR ficam explicitamente indisponíveis sem base validada de falhas e intervalos operacionais.

Não há agregado `Dashboard` gravando totais em uma tabela. As fórmulas e populações estão em [algorithms.md](../algorithms.md). Ao investigar um número, procure primeiro os registros que entram na população, depois os filtros e só então a divisão.

## 16. Recursos e banco: o que cada migration acrescenta

[application.properties](../../src/main/resources/application.properties) configura DataSource, Kafka, limites multipart e documentação. Flyway lê `src/main/resources/db/migration`. A ordem é numérica: V10 vem depois de V9, mesmo que uma listagem alfabética mostre outra ordem.

| Migration | Papel na evolução |
|---|---|
| [V1](../../src/main/resources/db/migration/V1__create_service_order_foundation.sql) | Identidade, frota, lotação, ordem, auditoria e outbox |
| [V2](../../src/main/resources/db/migration/V2__create_checklists_and_revisions.sql) | Checklist versionado, revisão, respostas, evidências e imutabilidade |
| [V3](../../src/main/resources/db/migration/V3__create_notification_inbox.sql) | Inbox e notificações |
| [V4](../../src/main/resources/db/migration/V4__create_completion_and_nonconformities.sql) | Classificações, NC, ciclos, ações, decisões e confirmação |
| [V5](../../src/main/resources/db/migration/V5__create_offline_operations.sql) | Dispositivos e recibos offline |
| [V6](../../src/main/resources/db/migration/V6__create_immutable_reports.sql) | PDF e preservação documental |
| [V7](../../src/main/resources/db/migration/V7__strengthen_history_and_rectification.sql) | Histórico, lotação sem sobreposição, cancelamento e retificação |
| [V8](../../src/main/resources/db/migration/V8__create_service_order_schedule.sql) | Reservas, intervalos e atendimento compatível |
| [V9](../../src/main/resources/db/migration/V9__preserve_treatment_and_sealing_identity.sql) | Autoria da selagem, verificação independente e preservação do tratamento |
| [V10](../../src/main/resources/db/migration/V10__preserve_offline_operation_content.sql) | Conteúdo/dependência de operações offline e recibo terminal imutável |
| [V11](../../src/main/resources/db/migration/V11__equipment_lifecycle.sql) | Versão e histórico de equipamento, frota normalizada e fingerprint de publicação |

O [modelo aplicado](../database/applied-model.dbml) representa as 34 tabelas criadas por essas migrations. O [modelo alvo](../database/target-model.dbml) inclui capacidades futuras. Não gere o schema de produção a partir do alvo como se tudo estivesse implementado.

As migrations contêm constraints e triggers que não aparecem integralmente no diagrama DBML. Consulte o SQL para comprovar imutabilidade, exclusão de intervalos e validações de vínculo. Migrations já aplicadas não devem ser editadas para adaptar um ambiente compartilhado; evolua com uma nova versão e backfill explícito quando necessário.

## 17. Testes: qual arquivo responde qual pergunta

| Arquivo ou grupo | O que demonstra |
|---|---|
| [EquipmentTest](../../src/test/java/com/asagitech/management/fleet/domain/EquipmentTest.java) | Normalização, identidade, versão e transições do equipamento |
| [ChecklistVersionTest](../../src/test/java/com/asagitech/management/checklists/domain/ChecklistVersionTest.java) | Estrutura e imutabilidade da publicação |
| [ServiceOrderTest](../../src/test/java/com/asagitech/management/serviceorders/domain/ServiceOrderTest.java) | Estado e cancelamento da ordem |
| [RevisionTest](../../src/test/java/com/asagitech/management/serviceorders/domain/RevisionTest.java) | Estado editável, versão e validações da revisão |
| [ChecklistCompletionTest](../../src/test/java/com/asagitech/management/serviceorders/domain/ChecklistCompletionTest.java) | Cálculo das pendências |
| [NonconformityTest](../../src/test/java/com/asagitech/management/nonconformities/domain/NonconformityTest.java) | Transições de NC e regras do ciclo |
| [ReservationTest](../../src/test/java/com/asagitech/management/scheduling/domain/ReservationTest.java) | Cancelamento, atendimento e versão da reserva |
| [OfflineOperationTest](../../src/test/java/com/asagitech/management/synchronization/domain/OfflineOperationTest.java) | Corpo da operação e dependência |
| [CanonicalManifestTest](../../src/test/java/com/asagitech/management/platform/CanonicalManifestTest.java) | Serialização determinística e preservação de campos |
| [EvidenceServiceTest](../../src/test/java/com/asagitech/management/serviceorders/application/EvidenceServiceTest.java) | Validação e coordenação de evidências |
| [ScheduleServiceTest](../../src/test/java/com/asagitech/management/scheduling/application/ScheduleServiceTest.java) | Coordenação da agenda pelas suas fronteiras |
| [SyncServiceTest](../../src/test/java/com/asagitech/management/synchronization/application/SyncServiceTest.java) | Recibos, replay, autorização e tratamento de falhas |
| [JsonOperationCodecTest](../../src/test/java/com/asagitech/management/synchronization/adapters/out/json/JsonOperationCodecTest.java) | Identidade estável do envelope offline |
| [ArchitectureTest](../../src/test/java/com/asagitech/management/ArchitectureTest.java) | Camadas, APIs públicas, ausência de ciclos e contextos esperados |
| [HealthHttpTest](../../src/test/java/com/asagitech/management/platform/HealthHttpTest.java) | Contrato HTTP básico de disponibilidade |
| [OpenApiHttpTest](../../src/test/java/com/asagitech/management/platform/OpenApiHttpTest.java) | Documentação e contratos expostos pelo OpenAPI |
| [OpenApiDisabledHttpTest](../../src/test/java/com/asagitech/management/platform/OpenApiDisabledHttpTest.java) | Desativação da documentação |
| [PostgresMigrationIT](../../src/test/java/com/asagitech/management/PostgresMigrationIT.java) | Aplicação Flyway e verificações do schema real |
| [ServiceOrderApiIT](../../src/test/java/com/asagitech/management/ServiceOrderApiIT.java) | Jornadas HTTP integradas, autorização, persistência, rollback, disputas, recibos e Kafka |

Testes de domínio usam Java puro. Testes de aplicação substituem fronteiras para observar coordenação. Integrações existentes usam PostgreSQL temporário via embedded-postgres e Kafka de teste; Docker não é requisito desse conjunto atual. Isso difere de afirmar que o repositório usa Testcontainers apenas porque ele aparece em uma orientação de arquitetura.

Os testes HTTP usam suporte de JWT de teste. Eles não demonstram emissão real de token por um OIDC externo nem a configuração final de TLS/audience da implantação.

```powershell
# Na raiz, com JDK 25
.\mvnw.cmd '-Dtest=EquipmentTest' test
.\mvnw.cmd '-Dtest=ArchitectureTest' test
.\mvnw.cmd '-Dit.test=ServiceOrderApiIT' verify
.\mvnw.cmd verify
```

Surefire executa `*Test`; Failsafe executa `*IT` no ciclo `verify`. A seleção `-Dit.test` seleciona integrações e não significa automaticamente pular os testes unitários. Relatórios ficam em `target/surefire-reports` e `target/failsafe-reports`.

Os comandos são instruções de execução, não uma declaração de que foram executados durante a redação deste guia. Para resultados já observados e seus limites, consulte [validation.md](../validation.md) e os [aceites da organização](../../specs/architecture-organization/tasks.md).

## 18. Documentação, especificações e ferramentas

| Arquivo/pasta | Como usar |
|---|---|
| [implementation-prompt.md](../implementation-prompt.md) | Regras de produto, algoritmos e objetivo original; confronte com o estado implementado |
| [architecture.md](../architecture.md) | Decisões da arquitetura executável |
| [context-map.md](../context-map.md) | Proprietários de escrita, APIs, leituras transversais e locks |
| [domain-modeling.md](../domain-modeling.md) | Responsabilidade, modelos, invariantes e tabelas |
| [api-guide.md](../api-guide.md) | Rotas, JSON, enums, erros e comportamento de reenvio |
| [offline-guide.md](../offline-guide.md) | Protocolo e obrigações do aplicativo offline |
| [database-guide.md](../database-guide.md) | Schema aplicado/alvo, 3FN, proteção relacional e migração |
| [swagger-guide.md](../swagger-guide.md) | Uso da documentação HTTP interativa |
| [architecture-master-guide.md](../architecture-master-guide.md) | Processo e critérios para evoluir a organização |
| [commit-guide.md](../commit-guide.md) | Mensagens de commit e numeração das branches |
| [specs/service-orders](../../specs/service-orders/spec.md) | Aceites da jornada operacional |
| [specs/equipment](../../specs/equipment/spec.md) | Comportamentos e planejamento da frota |
| [specs/domain-modeling](../../specs/domain-modeling/spec.md) | Escopo da modelagem comportamental |
| [specs/architecture-organization](../../specs/architecture-organization/spec.md) | Aceites e desenho da reorganização |
| [specs/swagger](../../specs/swagger/spec.md) | Especificação da documentação HTTP |
| [scripts/generate_project_guide.py](../../scripts/generate_project_guide.py) | Regenera o inventário de arquivos e operações |
| [scripts/generate_database_diagram.py](../../scripts/generate_database_diagram.py) | Gera Mermaid a partir de DBML |

Nas features que possuem os três arquivos, `spec.md` descreve comportamento, `plan.md` descreve desenho e `tasks.md` acompanha trabalho e evidências. ADRs registram decisões duradouras e suas consequências. Este guia não substitui o contrato ou o histórico da decisão.

## 19. Roteiro de investigação na IDE

Se uma transferência falhou, não comece alterando SQL por tentativa. Siga o ponto em que o resultado muda:

1. Confira método, URL, token, escopos, JSON e versão enviados.
2. Localize a rota no controller e coloque um breakpoint no método.
3. Entre no serviço e observe se o ator e as duas frentes foram autorizados.
4. Compare a versão-base com a versão carregada e veja se o ramo de replay corresponde à intenção.
5. Entre na operação do domínio e identifique a condição que recusou a transição.
6. Se chegou à persistência, examine parâmetros, locks e eventual violação de constraint.
7. Verifique o código de erro retornado e o teste que deveria cobrir esse resultado.

Para localizar arquivos e consumidores pelo terminal:

```powershell
rg --files src/main/java
rg -n 'class EquipmentService|record Equipment' src/main/java
rg -n 'service\.transfer|requireWorkFront|VERSION_CONFLICT' src/main/java
rg -n 'transfer|allocation|concurrent' src/test/java
```

Faça a mesma investigação para uma revisão: diferencie erro de formato, falta de autorização, versão antiga, pendência de conteúdo e falha técnica. Cada um pede uma correção diferente.

## 20. Uma primeira alteração segura

Escolha uma regra pequena e escreva seu aceite na especificação correspondente. Localize o ponto de entrada e um teste de comportamento. Para regra nova, execute o teste primeiro e confirme a falha esperada; para refatoração, caracterize o comportamento existente quando faltar cobertura.

Implemente a regra no domínio ou na aplicação conforme a responsabilidade. Complemente persistência, autorização e contrato apenas quando a intenção exigir. Execute os testes afetados e as verificações arquiteturais; para SQL, locks ou rollback, use PostgreSQL real. Atualize somente a documentação afetada.

Antes do commit, revise o diff e confira que não incluiu `.env`, tokens, logs ou `target`. As branches seguem sequência única: `feature-001-domain-modeling`, `feature-002-architecture-organization`, depois o próximo número livre. Consulte branches locais e remotas antes de criar uma nova.

Ao explicar a entrega, diga qual comportamento mudou, quais testes realmente executou e quais limites restam. O objetivo não é preencher todas as pastas possíveis; é entregar o fluxo necessário com regras demonstradas e responsabilidades compreensíveis.
