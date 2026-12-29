# Mapa de arquivos Java por entidade

Este índice descreve os arquivos centrais explicados nas páginas das 36 tabelas. Um arquivo pode atender várias tabelas; não duplique regras por procurar correspondência um-para-um entre classe e relação SQL. Para o inventário completo de produção, testes e configuração, consulte [project-structure](../../project-structure.md).

## Núcleo e bordas relacionados às entidades

### AccessAdministration

[AccessAdministration.java](../../../src/main/java/com/asagitech/management/access/application/AccessAdministration.java)

Define os records User/WorkFront e as operações de provisionamento. Não é o usuário de domínio nem um serviço que valida JWT.

**Métodos/pontos de entrada:** `createUser`, `createWorkFront`, `grantWorkFront`.

**Entidades explicadas:** [usuario](user.md), [frente_trabalho](work-front.md), [usuario_frente](user-work-front.md).

### AccessCatalogController

[AccessCatalogController.java](../../../src/main/java/com/asagitech/management/access/adapters/in/http/AccessCatalogController.java)

Recebe os comandos HTTP administrativos de usuário, frente e concessão. Encaminha os records para AccessAdministration; o escopo de bootstrap é aplicado pela segurança HTTP.

**Métodos/pontos de entrada:** `user`, `front`, `grant`.

**Entidades explicadas:** [usuario](user.md), [frente_trabalho](work-front.md), [usuario_frente](user-work-front.md).

### AccessPolicy

[AccessPolicy.java](../../../src/main/java/com/asagitech/management/access/api/AccessPolicy.java)

Contrato entre módulos para obter ator ativo e exigir frente. Evita que cada caso de uso reimplemente a consulta de identidade.

**Métodos/pontos de entrada:** `actor`, `requireWorkFront`.

**Entidades explicadas:** [usuario](user.md), [frente_trabalho](work-front.md), [usuario_frente](user-work-front.md).

### AccessQueryController

[AccessQueryController.java](../../../src/main/java/com/asagitech/management/access/adapters/in/http/AccessQueryController.java)

Expõe consultas de frentes e responsáveis. Converte projeções internas em respostas HTTP explícitas usando o mapper configurado.

**Métodos/pontos de entrada:** `fronts`, `users`.

**Entidades explicadas:** [usuario](user.md), [frente_trabalho](work-front.md).

### ChecklistCompletion

[ChecklistCompletion.java](../../../src/main/java/com/asagitech/management/serviceorders/domain/ChecklistCompletion.java)

Calcula impedimentos por item. Resposta obrigatória, NA, observação e foto não são substituídos por um percentual visual de preenchimento.

**Métodos/pontos de entrada:** `pending`.

**Entidades explicadas:** [item_checklist](checklist-item.md), [resposta_ordem_servico](service-order-answer.md).

### ChecklistController

[ChecklistController.java](../../../src/main/java/com/asagitech/management/checklists/adapters/in/http/ChecklistController.java)

Recebe publicação integral de modelo/versão/grupos/itens. A URL de catálogo é compatibilidade HTTP; a responsabilidade é de Checklists.

**Métodos/pontos de entrada:** `checklist`.

**Entidades explicadas:** [modelo_checklist](checklist-model.md), [versao_checklist](checklist-version.md).

- **`checklist`:** Extrai subject do principal e passa o comando integral para publish; o retorno void não promete uma árvore completa no corpo.

### ChecklistDefinition

[ChecklistDefinition.java](../../../src/main/java/com/asagitech/management/checklists/api/ChecklistDefinition.java)

Contrato consumido por Execução para elegibilidade e regras dos itens. Não entrega o agregado de publicação para outro módulo alterar.

**Métodos/pontos de entrada:** `eligible`, `items`.

**Entidades explicadas:** [categoria_equipamento](equipment-category.md), [versao_checklist](checklist-version.md), [item_checklist](checklist-item.md).

### ChecklistPublication

[ChecklistPublication.java](../../../src/main/java/com/asagitech/management/checklists/application/ChecklistPublication.java)

Define os records do comando de publicação. A hierarquia enviada é conteúdo proposto; só se torna publicação após validação e commit.

**Métodos/pontos de entrada:** tipo de dados ou contrato; veja seus componentes.

**Entidades explicadas:** [modelo_checklist](checklist-model.md), [grupo_checklist](checklist-group.md).

### ChecklistQueryController

[ChecklistQueryController.java](../../../src/main/java/com/asagitech/management/checklists/adapters/in/http/ChecklistQueryController.java)

Expõe lista e conteúdo de checklist e converte mapas internos em Summary/Details/Item. IDs do equipamento delimitam a autorização.

**Métodos/pontos de entrada:** `checklists`, `checklist`.

**Entidades explicadas:** [versao_checklist](checklist-version.md).

- **`checklists`:** Consulta versões compatíveis e converte cada projeção para Summary com stream/map/toList.
- **`checklist`:** Consulta o UUID de versão para o equipamento e converte a projeção para Details, sem escrever a publicação.

### ChecklistRepository

[ChecklistRepository.java](../../../src/main/java/com/asagitech/management/checklists/application/ChecklistRepository.java)

Porta de persistência da publicação. O contrato recebe conteúdo validado e identidade determinística para a gravação.

**Métodos/pontos de entrada:** `store`.

**Entidades explicadas:** [modelo_checklist](checklist-model.md).

### ChecklistService

[ChecklistService.java](../../../src/main/java/com/asagitech/management/checklists/application/ChecklistService.java)

Verifica ator e estrutura, monta ChecklistVersion e coordena a gravação transacional. Não numera versões por uma leitura solta no controller.

**Métodos/pontos de entrada:** `publish`.

**Entidades explicadas:** [modelo_checklist](checklist-model.md), [versao_checklist](checklist-version.md), [grupo_checklist](checklist-group.md).

- **`publish`:** Exige ator, valida grupos/itens nulos, monta o domínio, publica em memória e coordena store na transação.

### ChecklistVersion

[ChecklistVersion.java](../../../src/main/java/com/asagitech/management/checklists/domain/ChecklistVersion.java)

Valida grupos, itens e códigos e constrói fingerprint do conteúdo. O comportamento de publicação justifica o modelo além de seus campos.

**Métodos/pontos de entrada:** `publicationFingerprint`, `addGroup`, `publish`, `text`, `id`, `groups`.

**Entidades explicadas:** [modelo_checklist](checklist-model.md), [versao_checklist](checklist-version.md), [grupo_checklist](checklist-group.md), [item_checklist](checklist-item.md).

- **`addGroup`:** Valida a adição local enquanto não publicado; não permite que a lista externa substitua regras.
- **`publish`:** Verifica grupos e itens da versão inteira, com conjuntos para IDs/códigos repetidos, antes de congelar o objeto.
- **`publicationFingerprint`:** Ordena o conteúdo segundo a estrutura da publicação e usa serialização de campos com tamanho explícito para identificar o replay.

### ClassificationCatalog

[ClassificationCatalog.java](../../../src/main/java/com/asagitech/management/nonconformities/application/ClassificationCatalog.java)

Porta administrativa das classificações. Não é contrato universal de cadastro de todos os módulos.

**Métodos/pontos de entrada:** `createComponent`, `createDefectType`.

**Entidades explicadas:** [componente](component.md), [tipo_defeito](defect-type.md).

### ClassificationController

[ClassificationController.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/ClassificationController.java)

Expõe cadastro de componente e tipo de defeito. Usa o sujeito autenticado e o proprietário Tratamento, apesar da URL catalog.

**Métodos/pontos de entrada:** `component`, `defect`.

**Entidades explicadas:** [componente](component.md), [tipo_defeito](defect-type.md).

### ClassificationQueryController

[ClassificationQueryController.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/ClassificationQueryController.java)

Expõe os dois catálogos de classificação, com respostas tipadas. A seleção kind é limitada pelas rotas suportadas.

**Métodos/pontos de entrada:** `classifications`.

**Entidades explicadas:** [componente](component.md), [tipo_defeito](defect-type.md).

### CompletionController

[CompletionController.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/CompletionController.java)

Recebe comandos de selagem e concordância com validação do corpo. O ator é extraído de Jwt, não aceito livremente do JSON.

**Métodos/pontos de entrada:** `seal`, `confirm`.

**Entidades explicadas:** [confirmacao_manifesto](manifest-confirmation.md).

### CompletionRepository

[CompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/application/CompletionRepository.java)

Contrato de selagem, comparação de replay e confirmação. A implementação cuida da materialização persistente, sem expor SQL ao caso de uso.

**Métodos/pontos de entrada:** `seal`, `matchesSeal`, `confirm`.

**Entidades explicadas:** [confirmacao_manifesto](manifest-confirmation.md).

### CompletionService

[CompletionService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/CompletionService.java)

Autoriza e verifica replay/pendências para selar. Chama a persistência e o contrato de abertura de NC dentro da mesma transação; confirmação exige hash e intenção válidos.

**Métodos/pontos de entrada:** `seal`, `confirm`.

**Entidades explicadas:** [revisao_ordem_servico](service-order-revision.md), [confirmacao_manifesto](manifest-confirmation.md), [nao_conformidade_revisao](nonconformity-revision-link.md).

- **`seal`:** Verifica se o conteúdo pode ser selado ou se é replay do mesmo resultado e coordena o commit completo.
- **`confirm`:** Exige hash correspondente e intenção antes de registrar o signatário autenticado.

### DatabaseTransactions

[DatabaseTransactions.java](../../../src/main/java/com/asagitech/management/platform/configuration/DatabaseTransactions.java)

Implementa TransactionRunner com TransactionTemplate/NESTED. Sem transação anterior abre a operação; dentro dela pode usar savepoint.

**Métodos/pontos de entrada:** tipo de dados ou contrato; veja seus componentes.

**Entidades explicadas:** [evento_saida](outbox-event.md).

### DocumentSource

[DocumentSource.java](../../../src/main/java/com/asagitech/management/serviceorders/api/DocumentSource.java)

Contrato público de Execução para Documentos: manifesto, frente e presença de confirmação. Não exporta a revisão mutável.

**Métodos/pontos de entrada:** `source`.

**Entidades explicadas:** [relatorio_ordem_servico](service-order-report.md).

### Equipment

[Equipment.java](../../../src/main/java/com/asagitech/management/fleet/domain/Equipment.java)

Representa estado e operações válidas da máquina. Normaliza frota, exige ativo/versão e produz estados seguintes preservando identidade.

**Métodos/pontos de entrada:** `requireVersion`, `requireActive`, `edit`, `transfer`, `deactivate`.

**Entidades explicadas:** [equipamento](equipment.md).

### EquipmentAccess

[EquipmentAccess.java](../../../src/main/java/com/asagitech/management/fleet/api/EquipmentAccess.java)

Contrato Java público com snapshots e locks operacionais. Consumidores recebem IDs e contexto escalar, sem modificar Equipment internamente.

**Métodos/pontos de entrada:** `current`, `lockActive`, `lock`.

**Entidades explicadas:** [equipamento](equipment.md).

### EquipmentController

[EquipmentController.java](../../../src/main/java/com/asagitech/management/fleet/adapters/in/http/EquipmentController.java)

Expõe detalhe, referências, edição, transferência, baixa e histórico. Não altera a lotação por uma chamada SQL direta no controller.

**Métodos/pontos de entrada:** `references`, `audit`, `get`, `history`, `edit`, `transfer`, `deactivate`.

**Entidades explicadas:** [fabricante](manufacturer.md), [equipamento](equipment.md), [lotacao_equipamento](equipment-allocation.md), [historico_equipamento](equipment-history.md).

### EquipmentRepository

[EquipmentRepository.java](../../../src/main/java/com/asagitech/management/fleet/application/EquipmentRepository.java)

Porta para estado do equipamento, lotações, referências e trilha. Allocation é projeção de leitura, não comando de transferência.

**Métodos/pontos de entrada:** `find`, `matches`, `insert`, `save`, `allocations`, `history`, `references`.

**Entidades explicadas:** [equipamento](equipment.md), [lotacao_equipamento](equipment-allocation.md), [historico_equipamento](equipment-history.md).

### EquipmentService

[EquipmentService.java](../../../src/main/java/com/asagitech/management/fleet/application/EquipmentService.java)

Coordena autorização, locks, versão, replay e persistência. Transferência exige origem e destino; tempo vem do Clock injetado.

**Métodos/pontos de entrada:** `create`, `get`, `audit`, `references`, `authorized`, `history`, `edit`, `transfer`, `deactivate`.

**Entidades explicadas:** [fabricante](manufacturer.md), [modelo_equipamento](equipment-model.md), [equipamento](equipment.md), [lotacao_equipamento](equipment-allocation.md), [historico_equipamento](equipment-history.md).

- **`create`:** Coordena identidade de cadastro, acesso inicial e gravação consistente de equipamento/lotação/histórico.
- **`transfer`:** Autoriza origem/destino, verifica replay/versão e persiste o estado seguinte sem alterar ordens históricas.
- **`deactivate`:** Exige motivo e versão, preservando dados anteriores; não cancela automaticamente todas as ordens e reservas.
- **`history`:** Consulta lotações autorizadas; audit é a trilha das ações, portanto os dois métodos não são sinônimos.

### EventOutbox

[EventOutbox.java](../../../src/main/java/com/asagitech/management/platform/api/EventOutbox.java)

Contrato técnico de append durável, usado no commit do fato. Não envia diretamente ao broker.

**Métodos/pontos de entrada:** `append`.

**Entidades explicadas:** [auditoria](service-order-audit.md), [evento_saida](outbox-event.md).

### Evidence

[Evidence.java](../../../src/main/java/com/asagitech/management/serviceorders/domain/Evidence.java)

Representa regras do arquivo aceito e seu conteúdo verificável. Procure limites e verificação de imagem para distinguir confiança no MIME de validação real.

**Métodos/pontos de entrada:** `content`, `hash`.

**Entidades explicadas:** [evidencia_resposta](answer-evidence.md).

### EvidenceController

[EvidenceController.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/EvidenceController.java)

Recebe multipart e devolve download binário autorizado. Encaminha ID, versão e arquivo; não aceita simplesmente um caminho remoto como evidência.

**Métodos/pontos de entrada:** `upload`, `download`.

**Entidades explicadas:** [evidencia_resposta](answer-evidence.md).

### EvidenceFile

[EvidenceFile.java](../../../src/main/java/com/asagitech/management/serviceorders/application/EvidenceFile.java)

Projeção usada no transporte interno de bytes e metadados. Não representa uma entidade JPA ou uma URL pública.

**Métodos/pontos de entrada:** `content`.

**Entidades explicadas:** [evidencia_resposta](answer-evidence.md).

### EvidenceService

[EvidenceService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/EvidenceService.java)

Valida tipo, imagem, bytes e replay e coordena o vínculo à revisão. Reutiliza o fluxo autorizado de revisão para upload/download.

**Métodos/pontos de entrada:** `upload`, `download`, `verifyImage`, `invalidImage`.

**Entidades explicadas:** [evidencia_resposta](answer-evidence.md).

### FleetCatalogCommands

[FleetCatalogCommands.java](../../../src/main/java/com/asagitech/management/fleet/application/FleetCatalogCommands.java)

Porta de comandos do catálogo de Frota. Seus tipos de entrada descrevem referências, sem criar agregados artificiais por tabela.

**Métodos/pontos de entrada:** `createManufacturer`, `createCategory`, `createModel`.

**Entidades explicadas:** [fabricante](manufacturer.md), [categoria_equipamento](equipment-category.md), [modelo_equipamento](equipment-model.md).

### FleetCatalogController

[FleetCatalogController.java](../../../src/main/java/com/asagitech/management/fleet/adapters/in/http/FleetCatalogController.java)

Recebe cadastros simples de fabricante/categoria/modelo e encaminha o ator autenticado aos comandos de Frota.

**Métodos/pontos de entrada:** `manufacturer`, `category`, `model`, `equipment`.

**Entidades explicadas:** [fabricante](manufacturer.md), [categoria_equipamento](equipment-category.md), [modelo_equipamento](equipment-model.md).

### JdbcAccessAdministration

[JdbcAccessAdministration.java](../../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessAdministration.java)

Valida/normaliza nomes e executa os INSERTs. grantWorkFront usa ON CONFLICT DO NOTHING para tornar a associação repetida inofensiva.

**Métodos/pontos de entrada:** `name`, `createUser`, `createWorkFront`, `grantWorkFront`.

**Entidades explicadas:** [usuario](user.md), [frente_trabalho](work-front.md), [usuario_frente](user-work-front.md).

### JdbcAccessDirectory

[JdbcAccessDirectory.java](../../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessDirectory.java)

Consulta frentes do ator e usuários ativos de uma frente autorizada. A lista de responsáveis não é uma listagem irrestrita de todas as identidades.

**Métodos/pontos de entrada:** `users`, `workFronts`.

**Entidades explicadas:** [usuario](user.md), [frente_trabalho](work-front.md), [usuario_frente](user-work-front.md).

### JdbcAccessPolicy

[JdbcAccessPolicy.java](../../../src/main/java/com/asagitech/management/access/adapters/out/persistence/JdbcAccessPolicy.java)

Traduz sub para usuario.id ativo e verifica usuario_frente. Deve ser lido antes de presumir que um JWT válido autoriza todo recurso.

**Métodos/pontos de entrada:** `actor`, `requireWorkFront`, `exists`.

**Entidades explicadas:** [usuario](user.md), [frente_trabalho](work-front.md), [usuario_frente](user-work-front.md).

### JdbcChecklistDefinition

[JdbcChecklistDefinition.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistDefinition.java)

Consulta publicação/categoria e as regras de itens. Leitura de itens também atende versões arquivadas preservadas por revisões antigas.

**Métodos/pontos de entrada:** `eligible`, `items`.

**Entidades explicadas:** [categoria_equipamento](equipment-category.md), [versao_checklist](checklist-version.md), [item_checklist](checklist-item.md).

### JdbcChecklistQueries

[JdbcChecklistQueries.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistQueries.java)

Monta projeções de versões elegíveis e perguntas por equipamento. Não é caminho de escrita ou reconstrução arbitrária do histórico.

**Métodos/pontos de entrada:** `checklists`, `checklist`.

**Entidades explicadas:** [modelo_checklist](checklist-model.md), [grupo_checklist](checklist-group.md).

### JdbcChecklistRepository

[JdbcChecklistRepository.java](../../../src/main/java/com/asagitech/management/checklists/adapters/out/persistence/JdbcChecklistRepository.java)

Bloqueia o modelo, compara replay, numera versão, arquiva a anterior e insere grupos/itens antes de publicar. Ordem dessas instruções importa para os triggers.

**Métodos/pontos de entrada:** `name`, `store`.

**Entidades explicadas:** [modelo_checklist](checklist-model.md), [versao_checklist](checklist-version.md), [grupo_checklist](checklist-group.md), [item_checklist](checklist-item.md).

- **`store`:** Serializa pelo modelo, compara identidade anterior e insere versão DRAFT/filhos antes de arquivar a anterior e publicar a nova.

### JdbcClassificationCatalog

[JdbcClassificationCatalog.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcClassificationCatalog.java)

Exige ator ativo e insere componente/tipo. A operação não abre NC; isso ocorre durante selagem.

**Métodos/pontos de entrada:** `name`, `createComponent`, `createDefectType`.

**Entidades explicadas:** [componente](component.md), [tipo_defeito](defect-type.md).

### JdbcClassificationQueries

[JdbcClassificationQueries.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcClassificationQueries.java)

Lista classificações após validar o ator. Não devolve o estado de tratamento das NCs.

**Métodos/pontos de entrada:** `classifications`.

**Entidades explicadas:** [componente](component.md), [tipo_defeito](defect-type.md).

### JdbcCompletionRepository

[JdbcCompletionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcCompletionRepository.java)

Materializa manifesto e hash, chama NonconformityRegistration, sela e grava outbox. matchesSeal compara autor/achados; confirm conserva a primeira confirmação por revisão/signatário.

**Métodos/pontos de entrada:** `seal`, `matchesSeal`, `confirm`.

**Entidades explicadas:** [revisao_ordem_servico](service-order-revision.md), [confirmacao_manifesto](manifest-confirmation.md), [nao_conformidade_revisao](nonconformity-revision-link.md).

- **`seal`:** Captura snapshots, monta manifesto, registra/vincula NCs, sela e inclui evento durável no mesmo fluxo.
- **`matchesSeal`:** Compara os elementos que permitem reconhecer reenvio autorizado da selagem.
- **`confirm`:** Insere revisão/signatário/hash/intenção; conflito do par revisão/signatário conserva a primeira linha.

### JdbcDocumentSource

[JdbcDocumentSource.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcDocumentSource.java)

Consulta manifesto preservado, frente histórica e existência de confirmação. Não gera PDF nem altera Execução.

**Métodos/pontos de entrada:** `source`.

**Entidades explicadas:** [confirmacao_manifesto](manifest-confirmation.md), [relatorio_ordem_servico](service-order-report.md).

### JdbcEquipmentAccess

[JdbcEquipmentAccess.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentAccess.java)

Implementa leitura/lock de equipamento e frente corrente. lockActive também exige equipamento ativo para novos fluxos operacionais.

**Métodos/pontos de entrada:** `lock`, `lockActive`, `current`, `missing`.

**Entidades explicadas:** [categoria_equipamento](equipment-category.md), [modelo_equipamento](equipment-model.md), [equipamento](equipment.md), [lotacao_equipamento](equipment-allocation.md).

### JdbcEquipmentRepository

[JdbcEquipmentRepository.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcEquipmentRepository.java)

find carrega o estado com a lotação aberta; insert cria equipamento/lotação/histórico; save troca lotação quando a frente muda e grava a trilha. matches ajuda a reconhecer reenvio.

**Métodos/pontos de entrada:** `matches`, `find`, `insert`, `save`, `allocate`, `history`, `allocations`, `references`.

**Entidades explicadas:** [fabricante](manufacturer.md), [modelo_equipamento](equipment-model.md), [equipamento](equipment.md), [lotacao_equipamento](equipment-allocation.md), [historico_equipamento](equipment-history.md).

- **`find`:** Se solicitado, bloqueia a máquina antes de projetar Equipment com a frente da lotação aberta.
- **`save`:** Atualiza estado; quando frente muda encerra a lotação corrente e insere a seguinte; registra histórico junto.
- **`matches`:** Procura versão/ação/motivo compatíveis na trilha para reconhecer repetição da transição.

### JdbcEventOutbox

[JdbcEventOutbox.java](../../../src/main/java/com/asagitech/management/platform/adapters/out/persistence/JdbcEventOutbox.java)

Persiste envelope/evento na outbox. Sua posição na transação evita notificar um fato que sofreu rollback.

**Métodos/pontos de entrada:** `append`.

**Entidades explicadas:** [auditoria](service-order-audit.md), [historico_nao_conformidade](nonconformity-history.md), [evento_saida](outbox-event.md).

### JdbcFleetCatalogCommands

[JdbcFleetCatalogCommands.java](../../../src/main/java/com/asagitech/management/fleet/adapters/out/persistence/JdbcFleetCatalogCommands.java)

Revalida ator e escreve as referências da frota. FKs/unicidades continuam arbitrando compatibilidade dos IDs e duplicidade no banco.

**Métodos/pontos de entrada:** `name`, `createManufacturer`, `createCategory`, `createModel`.

**Entidades explicadas:** [fabricante](manufacturer.md), [categoria_equipamento](equipment-category.md), [modelo_equipamento](equipment-model.md).

### JdbcNonconformityRegistration

[JdbcNonconformityRegistration.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcNonconformityRegistration.java)

register verifica se o achado já existe. Se existir, exige mesma ordem/item/classificação em retificação; se não, abre NC/histórico. Por fim insere o vínculo à resposta da revisão.

**Métodos/pontos de entrada:** `register`, `exists`.

**Entidades explicadas:** [componente](component.md), [tipo_defeito](defect-type.md), [nao_conformidade](nonconformity.md), [nao_conformidade_revisao](nonconformity-revision-link.md), [historico_nao_conformidade](nonconformity-history.md).

### JdbcNotificationInbox

[JdbcNotificationInbox.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationInbox.java)

Marca evento processado e insere notificações na mesma transação. UNION e constraints deduplicam candidatos ainda ativos e associados à frente.

**Métodos/pontos de entrada:** `receive`, `gen_random_uuid`.

**Entidades explicadas:** [evento_processado](inbox-event.md), [notificacao](notification.md).

- **`receive`:** Tenta inserir consumidor/evento; duplicidade encerra o processamento. Se novo, cria notificações para candidatos ativos/autorizados na mesma transação.

### JdbcNotificationQueries

[JdbcNotificationQueries.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/persistence/JdbcNotificationQueries.java)

Filtra destinatário e associação atual à frente; markRead usa coalesce para preservar o primeiro instante de leitura.

**Métodos/pontos de entrada:** `list`, `markRead`, `exists`.

**Entidades explicadas:** [notificacao](notification.md).

- **`list`:** Exige destinatário e vínculo atual à frente da ordem, com limite/offset.
- **`markRead`:** Atualiza por destinatário autorizado usando coalesce, preservando o primeiro instante de leitura.

### JdbcOrderRepository

[JdbcOrderRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderRepository.java)

Grava ordem, cancelamento, auditoria e evento por portas. search usa filtros parametrizados e snapshot REPEATABLE_READ para total e página; history consulta revisões/eventos/NCs.

**Métodos/pontos de entrada:** `lockEquipmentWorkFront`, `find`, `search`, `insert`, `cancel`, `recordEvent`, `history`, `map`.

**Entidades explicadas:** [ordem_servico](service-order.md), [auditoria](service-order-audit.md).

- **`search`:** Usa os mesmos filtros parametrizados no total e nos itens em REPEATABLE_READ, evitando paginação antes do escopo.
- **`cancel`:** Atualiza somente a ordem OPEN na versão esperada; o número de linhas alteradas indica quem venceu a disputa.
- **`recordEvent`:** Insere auditoria e chama a porta da outbox na transação da operação, sem publicar diretamente no Kafka.

### JdbcOrderScheduling

[JdbcOrderScheduling.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcOrderScheduling.java)

Bloqueia/verifica ordem e comprova equipamento, frente, estado e revisão selada para o atendimento.

**Métodos/pontos de entrada:** `requireExecuted`.

**Entidades explicadas:** [agendamento_ordem_servico](service-order-schedule.md).

### JdbcRadarStore

[JdbcRadarStore.java](../../../src/main/java/com/asagitech/management/analytics/adapters/out/persistence/JdbcRadarStore.java)

Insere amostra/causas, captura frota e frente históricas e monta registros em consulta com JOIN. Usa snapshot para leitura; constraints diferidas verificam o total no commit.

**Métodos/pontos de entrada:** `find`, `insert`, `list`, `read`.

**Entidades explicadas:** [amostra_radar](radar-sample.md), [causa_amostra_radar](radar-sample-cause.md).

- **`insert`:** Grava pai/causas e captura snapshot de frota na transação do serviço; o commit verifica a soma diferida.
- **`list`:** Aplica frente histórica, janela e equipamento antes de reconstruir as amostras.
- **`read`:** Agrupa linhas do JOIN por amostra, evitando contar suas horas uma vez para cada causa.

### JdbcReportRepository

[JdbcReportRepository.java](../../../src/main/java/com/asagitech/management/documents/adapters/out/persistence/JdbcReportRepository.java)

Busca a fonte por contrato de Execução e persiste/recupera PDF. A unicidade da revisão/template resolve a identidade do documento gerado.

**Métodos/pontos de entrada:** `source`, `findForRevision`, `find`, `save`, `map`.

**Entidades explicadas:** [relatorio_ordem_servico](service-order-report.md).

### JdbcRevisionRepository

[JdbcRevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/out/persistence/JdbcRevisionRepository.java)

Cria/copia revisões, carrega regras/respostas, grava lote e evidência e incrementa versão. content projeta perguntas/arquivos/achados; evidence recupera bytes pelo vínculo preservado.

**Métodos/pontos de entrada:** `create`, `rectify`, `gen_random_uuid`, `get`, `lock`, `items`, `answers`, `saveAnswers`, `incrementVersion`, `evidenceExists`, `addEvidence`, `content`, `evidence`.

**Entidades explicadas:** [grupo_checklist](checklist-group.md), [item_checklist](checklist-item.md), [revisao_ordem_servico](service-order-revision.md), [resposta_ordem_servico](service-order-answer.md), [evidencia_resposta](answer-evidence.md), [nao_conformidade_revisao](nonconformity-revision-link.md).

- **`lock`:** Usa a ordem pai/revisão para coordenar alterações concorrentes conforme o protocolo do módulo.
- **`saveAnswers`:** Materializa apenas o lote enviado; a transação e as guardas do caso de uso impedem aceite parcial.
- **`incrementVersion`:** Registra que o conteúdo mudou, mesmo quando a alteração foi em um filho.
- **`content`:** Lê perguntas da versão fixa, metadados de evidência e achados vinculados; não substitui download de bytes.

### JdbcScheduleRepository

[JdbcScheduleRepository.java](../../../src/main/java/com/asagitech/management/scheduling/adapters/out/persistence/JdbcScheduleRepository.java)

Implementa locks, inserção e atualizações da reserva. O trigger de agenda complementa a disputa concorrente e a compatibilidade do atendimento.

**Métodos/pontos de entrada:** `lockEquipmentFront`, `find`, `insert`, `fulfill`, `cancel`, `list`, `map`.

**Entidades explicadas:** [agendamento_ordem_servico](service-order-schedule.md).

### JdbcSyncStore

[JdbcSyncStore.java](../../../src/main/java/com/asagitech/management/synchronization/adapters/out/persistence/JdbcSyncStore.java)

Registra dispositivo, bloqueia proprietário não revogado e lê/grava recibos. find usa a chave composta; applied exige estado APPLIED no mesmo dispositivo.

**Métodos/pontos de entrada:** `register`, `lockOwner`, `find`, `applied`, `save`.

**Entidades explicadas:** [dispositivo](device.md), [operacao_sincronizacao](sync-operation.md).

- **`lockOwner`:** Consulta dispositivo não revogado com FOR UPDATE e compara usuário autenticado.
- **`find`:** Busca recibo pela chave dispositivo/operação, sem executar comando outra vez.
- **`applied`:** Confere se a dependência terminou APPLIED no mesmo dispositivo.
- **`save`:** Persiste payload, dependência, hash, estado e resultado para sobreviver a ACK perdido.

### JdbcTreatmentRepository

[JdbcTreatmentRepository.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/out/persistence/JdbcTreatmentRepository.java)

Consulta frente por origem da NC e cycleId aberto. submit insere ciclo/ação e atualiza NC; review insere decisão e encerra ciclo; recordHistory registra trilha e outbox.

**Métodos/pontos de entrada:** `load`, `get`, `list`, `missing`, `lock`, `assign`, `submit`, `cycle`, `review`, `recordHistory`.

**Entidades explicadas:** [nao_conformidade](nonconformity.md), [ciclo_tratamento](treatment-cycle.md), [acao_corretiva](corrective-action.md), [validacao_correcao](correction-review.md), [historico_nao_conformidade](nonconformity-history.md).

- **`get`:** Deriva a frente pela origem e inclui subconsulta do ciclo aberto; não reconstrói todo o histórico de intervenções.
- **`submit`:** Numera/insere ciclo, registra a ação e atualiza o estado/versionamento da NC.
- **`review`:** Insere decisão única do ciclo, encerra tentativa e define conclusão conforme o resultado.
- **`recordHistory`:** Acrescenta trilha imutável e evento durável do tratamento.

### JsonOperationCodec

[JsonOperationCodec.java](../../../src/main/java/com/asagitech/management/synchronization/adapters/out/json/JsonOperationCodec.java)

Calcula identidade do envelope incluindo tipo/payload/dependência e serializa falhas. Mudar a canonização sem versionar quebraria replays.

**Métodos/pontos de entrada:** `hash`, `failure`.

**Entidades explicadas:** [operacao_sincronizacao](sync-operation.md).

### Nonconformity

[Nonconformity.java](../../../src/main/java/com/asagitech/management/nonconformities/domain/Nonconformity.java)

Modelo de estado da NC com regras de atribuição, submissão e verificação. O fato de existir uma linha não permite pular transições.

**Métodos/pontos de entrada:** `requireVersion`, `assign`, `submit`, `review`.

**Entidades explicadas:** [nao_conformidade](nonconformity.md), [ciclo_tratamento](treatment-cycle.md), [acao_corretiva](corrective-action.md), [validacao_correcao](correction-review.md).

### NonconformityRegistration

[NonconformityRegistration.java](../../../src/main/java/com/asagitech/management/nonconformities/api/NonconformityRegistration.java)

Contrato público usado na selagem para abrir/vincular a NC. Sua execução participa da transação local do chamador.

**Métodos/pontos de entrada:** `register`.

**Entidades explicadas:** [nao_conformidade_revisao](nonconformity-revision-link.md).

### NotificationConfiguration

[NotificationConfiguration.java](../../../src/main/java/com/asagitech/management/notifications/configuration/NotificationConfiguration.java)

Conecta o processamento Kafka, retry e DLT quando habilitado. Entrega push externa não é implementada por essa configuração.

**Métodos/pontos de entrada:** `notificationErrorHandler`.

**Entidades explicadas:** [evento_processado](inbox-event.md).

### NotificationController

[NotificationController.java](../../../src/main/java/com/asagitech/management/notifications/adapters/in/http/NotificationController.java)

Expõe notificações privadas e marcação de leitura. Exige o ator autenticado, não um destinatário arbitrário no filtro.

**Métodos/pontos de entrada:** `list`, `read`.

**Entidades explicadas:** [notificacao](notification.md).

### NotificationEvent

[NotificationEvent.java](../../../src/main/java/com/asagitech/management/notifications/application/NotificationEvent.java)

Dados do fato necessários à distribuição, incluindo identidade original do evento. Não é um comando para executar a ordem novamente.

**Métodos/pontos de entrada:** tipo de dados ou contrato; veja seus componentes.

**Entidades explicadas:** [evento_processado](inbox-event.md).

### NotificationInbox

[NotificationInbox.java](../../../src/main/java/com/asagitech/management/notifications/application/NotificationInbox.java)

Porta do processamento idempotente de notificação; o broker não substitui a deduplicação de negócio.

**Métodos/pontos de entrada:** `receive`.

**Entidades explicadas:** [evento_processado](inbox-event.md).

### NotificationListener

[NotificationListener.java](../../../src/main/java/com/asagitech/management/notifications/adapters/in/kafka/NotificationListener.java)

Traduz mensagem Kafka para NotificationEvent e chama a inbox. O resultado persistido precisa anteceder a confirmação do processamento.

**Métodos/pontos de entrada:** `receive`.

**Entidades explicadas:** [evento_processado](inbox-event.md), [notificacao](notification.md).

### NotificationPublisher

[NotificationPublisher.java](../../../src/main/java/com/asagitech/management/notifications/adapters/out/kafka/NotificationPublisher.java)

Seleciona o primeiro pendente por agregado com SKIP LOCKED, publica com chave de agregado e registra tentativas/ACK. ACK perdido pode produzir repetição.

**Métodos/pontos de entrada:** `publishPending`.

**Entidades explicadas:** [evento_saida](outbox-event.md).

- **`publishPending`:** Seleciona primeiro evento pendente por agregado, aguarda ACK e atualiza tentativa/publicação; falha de ACK mantém o evento elegível para retry.

### NotificationQueries

[NotificationQueries.java](../../../src/main/java/com/asagitech/management/notifications/application/NotificationQueries.java)

Porta de lista/leitura de notificações. Não é um serviço de envio push.

**Métodos/pontos de entrada:** `list`, `markRead`.

**Entidades explicadas:** [notificacao](notification.md).

### NotificationResponses

[NotificationResponses.java](../../../src/main/java/com/asagitech/management/notifications/adapters/in/http/NotificationResponses.java)

Records HTTP de notificação; readAt pode ser null. Não confundir com a tabela de inbox ou o envelope Kafka.

**Métodos/pontos de entrada:** tipo de dados ou contrato; veja seus componentes.

**Entidades explicadas:** [notificacao](notification.md).

### OfflineOperation

[OfflineOperation.java](../../../src/main/java/com/asagitech/management/synchronization/domain/OfflineOperation.java)

Mantém identidade, conteúdo e dependência e rejeita reutilização incompatível. Não substitui a fila local persistente de um cliente real.

**Métodos/pontos de entrada:** `requireSameContent`, `requireDependency`.

**Entidades explicadas:** [operacao_sincronizacao](sync-operation.md).

### OperationCodec

[OperationCodec.java](../../../src/main/java/com/asagitech/management/synchronization/application/OperationCodec.java)

Fronteira para hash/serialização de resultado de erro. Mantém detalhes de JSON fora do fluxo central de sincronização.

**Métodos/pontos de entrada:** `hash`, `failure`.

**Entidades explicadas:** [operacao_sincronizacao](sync-operation.md).

### OrderController

[OrderController.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/OrderController.java)

Recebe abertura/cancelamento e consulta ordens. search preserva array v1 e coloca metadados da página nos headers.

**Métodos/pontos de entrada:** `create`, `get`, `history`, `list`, `cancel`.

**Entidades explicadas:** [ordem_servico](service-order.md).

### OrderDetails

[OrderDetails.java](../../../src/main/java/com/asagitech/management/serviceorders/application/OrderDetails.java)

Projeção do estado da ordem; toDomain permite aplicar transições sem expor o adaptador JDBC como domínio.

**Métodos/pontos de entrada:** `toDomain`.

**Entidades explicadas:** [ordem_servico](service-order.md).

### OrderPage

[OrderPage.java](../../../src/main/java/com/asagitech/management/serviceorders/application/OrderPage.java)

Transporta itens, total, limite e offset. hasNext compara os itens recebidos com o total, sem inferir total apenas do tamanho da página.

**Métodos/pontos de entrada:** `hasNext`.

**Entidades explicadas:** [ordem_servico](service-order.md).

### OrderRepository

[OrderRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/application/OrderRepository.java)

Contrato de persistência e histórico da ordem. Não é um repositório genérico para qualquer tabela.

**Métodos/pontos de entrada:** `history`, `lockEquipmentWorkFront`, `find`, `search`, `insert`, `cancel`, `recordEvent`.

**Entidades explicadas:** [ordem_servico](service-order.md), [auditoria](service-order-audit.md).

### OrderScheduling

[OrderScheduling.java](../../../src/main/java/com/asagitech/management/serviceorders/api/OrderScheduling.java)

Contrato de Execução para verificar se uma ordem pode atender determinada programação. Não aceita apenas uma data de conclusão.

**Métodos/pontos de entrada:** `requireExecuted`.

**Entidades explicadas:** [agendamento_ordem_servico](service-order-schedule.md).

### OrderService

[OrderService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/OrderService.java)

Obtém ator/frente, reconhece replay de abertura e coordena cancelamento com versão. search autoriza e valida filtros antes da consulta SQL.

**Métodos/pontos de entrada:** `create`, `get`, `history`, `search`, `cancel`.

**Entidades explicadas:** [ordem_servico](service-order.md), [auditoria](service-order-audit.md).

- **`create`:** Bloqueia equipamento ativo, fixa frente e reconhece ID já usado apenas no contexto compatível de ator/equipamento.
- **`search`:** Exige frente e valida limite/offset/janela antes de delegar ao adaptador.
- **`cancel`:** Aplica a regra de cancelamento e exige sucesso da atualização condicional antes de registrar o fato.

### PdfReportRenderer

[PdfReportRenderer.java](../../../src/main/java/com/asagitech/management/documents/adapters/out/pdf/PdfReportRenderer.java)

Implementação PDFBox que lê a fonte preservada e produz bytes. Não busca cadastros atuais para reescrever o manifesto histórico.

**Métodos/pontos de entrada:** `render`, `wrap`.

**Entidades explicadas:** [relatorio_ordem_servico](service-order-report.md).

### RadarConfiguration

[RadarConfiguration.java](../../../src/main/java/com/asagitech/management/analytics/configuration/RadarConfiguration.java)

Conecta store, acesso, Frota, transação e Clock ao serviço. Não contém a fórmula nem uma segunda forma de gravar amostras.

**Métodos/pontos de entrada:** `radarService`.

**Entidades explicadas:** [amostra_radar](radar-sample.md).

### RadarController

[RadarController.java](../../../src/main/java/com/asagitech/management/analytics/adapters/in/http/RadarController.java)

Recebe amostra validada e expõe consulta mensal e origem por ID. Contrato usa período mensal, não os instantes da consulta de ordens.

**Métodos/pontos de entrada:** `record`, `get`, `calculate`.

**Entidades explicadas:** [amostra_radar](radar-sample.md), [causa_amostra_radar](radar-sample-cause.md).

### RadarMetrics

[RadarMetrics.java](../../../src/main/java/com/asagitech/management/analytics/domain/RadarMetrics.java)

Java puro com Sample/Cause e algoritmos de totais, Pareto e R(t). Horas/falhas vêm de dados declarados; não são inferidas de NCs.

**Métodos/pontos de entrada:** `totals`, `reliability`, `paretoEquipment`, `pareto`.

**Entidades explicadas:** [amostra_radar](radar-sample.md), [causa_amostra_radar](radar-sample-cause.md).

- **`totals`:** Soma numeradores e falhas antes de dividir; não calcula média simples das médias mensais.
- **`reliability`:** Retorna exp(-t/MTBF) com guardas de base/horizonte, assumindo taxa constante.
- **`pareto`:** Ordena causas por quantidade e nome e divide acumulado pelo total, com arredondamento percentual.
- **`paretoEquipment`:** Conserva UUID como identidade e usa o rótulo só para exibição/desempate.

### RadarService

[RadarService.java](../../../src/main/java/com/asagitech/management/analytics/application/RadarService.java)

Coordena usuário/frente, lock e replay da amostra e consulta os fatos. Soma por mês e por equipamento estável antes de montar a resposta com fórmula/basis/sourceIds.

**Métodos/pontos de entrada:** `record`, `get`, `calculate`.

**Entidades explicadas:** [amostra_radar](radar-sample.md), [causa_amostra_radar](radar-sample-cause.md).

- **`record`:** Bloqueia equipamento, procura replay e exige frente histórica se já existir; nova coleta exige equipamento ativo e frente atual autorizada.
- **`calculate`:** Autoriza janela mensal, consulta fatos e usa mapas separados para mês, causa, identidade e rótulo do equipamento antes dos cálculos.
- **`get`:** Recupera a amostra e sua referência de origem somente após conferir a frente preservada.

### RadarStore

[RadarStore.java](../../../src/main/java/com/asagitech/management/analytics/application/RadarStore.java)

Porta de leitura/inserção das amostras. Não altera as tabelas de ordens ou de tratamento.

**Métodos/pontos de entrada:** `find`, `insert`, `list`.

**Entidades explicadas:** [amostra_radar](radar-sample.md), [causa_amostra_radar](radar-sample-cause.md).

### ReportController

[ReportController.java](../../../src/main/java/com/asagitech/management/documents/adapters/in/http/ReportController.java)

Expõe geração do relatório e download binário. Retorna identidade/hash; baixar exige nova autorização.

**Métodos/pontos de entrada:** `generate`, `file`.

**Entidades explicadas:** [relatorio_ordem_servico](service-order-report.md).

### ReportRepository

[ReportRepository.java](../../../src/main/java/com/asagitech/management/documents/application/ReportRepository.java)

Porta para fonte e arquivo persistido. Report contém a identidade da revisão/template e os bytes preservados.

**Métodos/pontos de entrada:** `source`, `findForRevision`, `find`, `save`.

**Entidades explicadas:** [relatorio_ordem_servico](service-order-report.md).

### ReportService

[ReportService.java](../../../src/main/java/com/asagitech/management/documents/application/ReportService.java)

Confere frente e confirmação, recupera relatório existente ou renderiza/calcula hash e persiste. download não assume que possuir o ID autoriza o arquivo.

**Métodos/pontos de entrada:** `generate`, `download`.

**Entidades explicadas:** [relatorio_ordem_servico](service-order-report.md).

- **`generate`:** Exige fonte confirmada, procura revisão/template já emitida e, se necessário, renderiza e calcula hash dos bytes.
- **`download`:** Recupera o PDF preservado e reautoriza pela frente da fonte, sem confiar na posse do ID.

### Reservation

[Reservation.java](../../../src/main/java/com/asagitech/management/scheduling/domain/Reservation.java)

Valida intervalo e transições RESERVED/FULFILLED/CANCELLED. Não decide sozinho se outro agregado já ocupa o mesmo horário.

**Métodos/pontos de entrada:** `requireVersion`, `fulfill`, `cancel`, `requireOpen`.

**Entidades explicadas:** [agendamento_ordem_servico](service-order-schedule.md).

### Revision

[Revision.java](../../../src/main/java/com/asagitech/management/serviceorders/domain/Revision.java)

Protege estado DRAFT/SEALED, versão, validação de respostas, selagem e confirmação do hash. Finding/Response são representações de seu comportamento, não tabelas JPA.

**Métodos/pontos de entrada:** `requireEditable`, `validateAnswers`, `requireSealable`, `confirm`, `requireRectifiable`.

**Entidades explicadas:** [item_checklist](checklist-item.md), [revisao_ordem_servico](service-order-revision.md), [resposta_ordem_servico](service-order-answer.md), [confirmacao_manifesto](manifest-confirmation.md).

### RevisionController

[RevisionController.java](../../../src/main/java/com/asagitech/management/serviceorders/adapters/in/http/RevisionController.java)

Recebe criação, retificação, lote e consultas da revisão. DTO HTTP não é autorização para editar qualquer propriedade persistida.

**Métodos/pontos de entrada:** `create`, `rectify`, `get`, `save`, `content`, `pending`.

**Entidades explicadas:** [revisao_ordem_servico](service-order-revision.md), [resposta_ordem_servico](service-order-answer.md).

### RevisionRepository

[RevisionRepository.java](../../../src/main/java/com/asagitech/management/serviceorders/application/RevisionRepository.java)

Porta de revisões, respostas, regras e evidências. Mantém SQL e bytes do banco fora da decisão de transição.

**Métodos/pontos de entrada:** `content`, `rectify`, `create`, `get`, `lock`, `items`, `answers`, `saveAnswers`, `incrementVersion`, `addEvidence`, `evidence`, `evidenceExists`.

**Entidades explicadas:** [revisao_ordem_servico](service-order-revision.md), [resposta_ordem_servico](service-order-answer.md), [evidencia_resposta](answer-evidence.md).

### RevisionService

[RevisionService.java](../../../src/main/java/com/asagitech/management/serviceorders/application/RevisionService.java)

Coordena versão fixa de checklist, autorização via ordem, retificação, lote, conteúdo e pendências. É o fluxo compartilhado com comandos offline.

**Métodos/pontos de entrada:** `create`, `rectify`, `get`, `save`, `content`, `pending`.

**Entidades explicadas:** [revisao_ordem_servico](service-order-revision.md), [resposta_ordem_servico](service-order-answer.md), [evidencia_resposta](answer-evidence.md).

- **`create`:** Relaciona ordem e versão elegível, respeitando a identidade da primeira revisão.
- **`rectify`:** Autoriza origem e cria novo rascunho preservando revisão anterior e motivo.
- **`save`:** Valida lote/versão e coordena respostas e incremento de conteúdo como uma operação.
- **`pending`:** Compara regras do formulário, respostas e evidências aceitas para produzir motivos impeditivos.

### ScheduleController

[ScheduleController.java](../../../src/main/java/com/asagitech/management/scheduling/adapters/in/http/ScheduleController.java)

Recebe reserva/cancelamento/atendimento e lista por intervalo. Programação é identificada por ID, não pela data apenas.

**Métodos/pontos de entrada:** `reserve`, `fulfill`, `cancel`, `list`.

**Entidades explicadas:** [agendamento_ordem_servico](service-order-schedule.md).

### ScheduleRepository

[ScheduleRepository.java](../../../src/main/java/com/asagitech/management/scheduling/application/ScheduleRepository.java)

Porta de consulta e escrita da agenda. Separa coordenação do caso de uso das instruções SQL.

**Métodos/pontos de entrada:** `toDomain`, `lockEquipmentFront`, `find`, `insert`, `fulfill`, `cancel`, `list`.

**Entidades explicadas:** [agendamento_ordem_servico](service-order-schedule.md).

### ScheduleService

[ScheduleService.java](../../../src/main/java/com/asagitech/management/scheduling/application/ScheduleService.java)

Autoriza equipamento/frente e responsável e coordena versão e transações. Atendimento valida ordem executada pelo contrato de Execução.

**Métodos/pontos de entrada:** `reserve`, `fulfill`, `cancel`, `lock`, `list`.

**Entidades explicadas:** [agendamento_ordem_servico](service-order-schedule.md).

- **`reserve`:** Autoriza equipamento/responsável e grava o intervalo identificado por UUID.
- **`fulfill`:** Exige versão e ordem executada compatível antes de vincular atendimento.
- **`cancel`:** Recusa motivo/estado inválido e reconhece replay compatível conforme contrato.

### ServiceOrder

[ServiceOrder.java](../../../src/main/java/com/asagitech/management/serviceorders/domain/ServiceOrder.java)

Protege cancelamento e versão no modelo da ordem. Não concentra a árvore de respostas e documentos.

**Métodos/pontos de entrada:** `cancel`, `workFrontId`, `version`, `id`, `equipmentId`, `openedAt`, `status`, `cancellationReason`, `cancelledAt`.

**Entidades explicadas:** [ordem_servico](service-order.md).

### SyncController

[SyncController.java](../../../src/main/java/com/asagitech/management/synchronization/adapters/in/http/SyncController.java)

Recebe dispositivo e envelope de operação; serializa payload para o protocolo. HTTP 200 devolve recibo cujo state ainda precisa ser avaliado.

**Métodos/pontos de entrada:** `register`, `apply`, `canonical`.

**Entidades explicadas:** [dispositivo](device.md), [operacao_sincronizacao](sync-operation.md).

### SyncOperations

[SyncOperations.java](../../../src/main/java/com/asagitech/management/synchronization/api/SyncOperations.java)

Contrato de registro e aplicação com Receipt. Não equivale ao armazenamento local no Android.

**Métodos/pontos de entrada:** `register`, `apply`.

**Entidades explicadas:** [dispositivo](device.md).

### SyncService

[SyncService.java](../../../src/main/java/com/asagitech/management/synchronization/application/SyncService.java)

Coordena propriedade do dispositivo, hash, dependência, replay e transação externa do recibo. Savepoint do comando permite registrar rejeição sem confirmar mudanças inválidas.

**Métodos/pontos de entrada:** `register`, `apply`.

**Entidades explicadas:** [dispositivo](device.md), [operacao_sincronizacao](sync-operation.md).

- **`register`:** Registra e verifica propriedade dentro da transação.
- **`apply`:** Bloqueia dispositivo, compara recibo/hash, confere dependência e executa o negócio com savepoint; só depois grava resultado terminal.

### SyncStore

[SyncStore.java](../../../src/main/java/com/asagitech/management/synchronization/application/SyncStore.java)

Porta do protocolo: proprietário, recibos, dependência aplicada e gravação. Não executa o negócio da ordem.

**Métodos/pontos de entrada:** `register`, `lockOwner`, `find`, `applied`, `save`.

**Entidades explicadas:** [dispositivo](device.md), [operacao_sincronizacao](sync-operation.md).

### TreatmentCommands

[TreatmentCommands.java](../../../src/main/java/com/asagitech/management/nonconformities/api/TreatmentCommands.java)

Contrato de consulta/tratamento exposto pelo módulo. A presença de get/list nessa interface não cria outro caminho de escrita fora do proprietário.

**Métodos/pontos de entrada:** `list`, `get`, `assign`, `submit`, `review`.

**Entidades explicadas:** [nao_conformidade](nonconformity.md).

### TreatmentController

[TreatmentController.java](../../../src/main/java/com/asagitech/management/nonconformities/adapters/in/http/TreatmentController.java)

Expõe lista/detalhe e comandos assign/submit/review. Versão esperada e cycleId são partes diferentes do comando de decisão.

**Métodos/pontos de entrada:** `list`, `get`, `assign`, `submit`, `review`.

**Entidades explicadas:** [nao_conformidade](nonconformity.md), [ciclo_tratamento](treatment-cycle.md), [acao_corretiva](corrective-action.md), [validacao_correcao](correction-review.md).

### TreatmentCycle

[TreatmentCycle.java](../../../src/main/java/com/asagitech/management/nonconformities/domain/TreatmentCycle.java)

Projeção de ciclo com origem, submissão/encerramento e executores, usada para validar a decisão corrente e a independência do verificador.

**Métodos/pontos de entrada:** `requireReviewable`.

**Entidades explicadas:** [ciclo_tratamento](treatment-cycle.md), [acao_corretiva](corrective-action.md), [validacao_correcao](correction-review.md).

### TreatmentRepository

[TreatmentRepository.java](../../../src/main/java/com/asagitech/management/nonconformities/application/TreatmentRepository.java)

Porta de tratamento e suas projeções. Contrata load/lock, alterações e trilha sem colocar JDBC no núcleo.

**Métodos/pontos de entrada:** `load`, `list`, `get`, `lock`, `assign`, `submit`, `cycle`, `review`, `recordHistory`.

**Entidades explicadas:** [ciclo_tratamento](treatment-cycle.md), [historico_nao_conformidade](nonconformity-history.md).

### TreatmentService

[TreatmentService.java](../../../src/main/java/com/asagitech/management/nonconformities/application/TreatmentService.java)

Autoriza frente histórica, bloqueia NC, exige versão e usa as transições do domínio. submit cria ciclo; review valida ciclo e ator antes de persistir decisão/histórico.

**Métodos/pontos de entrada:** `list`, `get`, `lock`, `assign`, `submit`, `review`.

**Entidades explicadas:** [nao_conformidade](nonconformity.md), [ciclo_tratamento](treatment-cycle.md), [acao_corretiva](corrective-action.md), [validacao_correcao](correction-review.md), [historico_nao_conformidade](nonconformity-history.md).

- **`list`:** Exige frente histórica, valida paginação/status e delega os filtros antes da paginação SQL.
- **`assign`:** Bloqueia a NC, exige versão e responsável autorizado, grava atribuição e trilha.
- **`submit`:** Confere executor e transição, cria ciclo/ação e devolve a identidade da tentativa.
- **`review`:** Exige versão, ciclo e verificador independente; persiste decisão, encerra ciclo e registra efeito.

### TreatmentState

[TreatmentState.java](../../../src/main/java/com/asagitech/management/nonconformities/domain/TreatmentState.java)

Enum e transições permitidas. Reprovação leva a IN_PROGRESS; simples atribuição de uma String não substitui essas guardas.

**Métodos/pontos de entrada:** `assign`, `submit`, `review`.

**Entidades explicadas:** [nao_conformidade](nonconformity.md).

## Como ler os arquivos de configuração

Configuration monta dependências, controller traduz HTTP, serviço coordena e adaptador persiste. A ausência de anotação Spring no serviço/domínio é deliberada. Uma interface em application é porta interna; api é a superfície autorizada entre módulos, não o conjunto de todas as rotas HTTP.

OpenAPI, segurança, relógio e tratamento de erro também participam das requisições, mas não são entidades do banco. Seus papéis e limites estão no [guia mestre](../../guia-mestre-apresentacao-backend.md).
