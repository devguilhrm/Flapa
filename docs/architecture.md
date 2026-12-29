# Arquitetura

## Decisão de execução

Um executável Spring Boot, um banco PostgreSQL e transações locais. Java 25 é o alvo de compilação e execução. JDBC explícito evita acoplamento de entidades do domínio ao ORM e permite savepoints na sincronização. Flyway controla todo DDL. Kafka atende notificações assíncronas; chamadas entre módulos usam contratos Java em `api`.

Foram retiradas dependências sem consumidores: JPA/Hibernate, MySQL, Eureka, Config Server, Lombok e a versão milestone de Modulith. ArchUnit verifica domínio e aplicação independentes de frameworks, ausência de ciclos e acesso entre módulos somente por `api`. Não foram criadas interfaces para cada classe.

## Módulos

| Pacote | Responsabilidade |
|---|---|
| `access` | Traduzir `sub` do JWT, provisionar identidade/frente e autorizar contexto |
| `fleet` | Equipamento, fabricante, categoria, modelo, lotação, transferência e baixa |
| `checklists` | Modelo de formulário, versão, grupos, itens e publicação |
| `serviceorders` | Ordens, revisões, respostas, evidências, pendências, selagem e retificação |
| `nonconformities` | Classificações, NC, atribuição, intervenção, ciclos e verificação independente |
| `documents` | Gerar e recuperar o PDF imutável de revisão confirmada |
| `scheduling` | Reservar, cancelar e vincular atendimento por ID |
| `synchronization` | Registrar dispositivos, deduplicar comandos, dependências e recibos |
| `notifications` | Publicar outbox, consumir Kafka, deduplicar inbox e disponibilizar leitura |
| `analytics` | Projeções autorizadas e cálculos sobre fatos persistidos |
| `platform` | Transações, relógio, eventos, erros, segurança HTTP e inicialização |

## Camadas

As fronteiras, dados, contratos operacionais e exceções de leitura estão em [context-map](context-map.md). O módulo de negócio `catalog` foi removido; as URLs de catálogo são preservadas por controllers dos respectivos proprietários. Execução e Agenda usam EquipmentAccess; Execução usa ChecklistDefinition; Documentos usa DocumentSource; Agenda valida atendimento por OrderScheduling. APIs não expõem agregados internos e todos os módulos descobertos são fiscalizados pelo ArchitectureTest.

Equipamentos têm `Equipment`/`EquipmentService`/`EquipmentRepository`; catálogo simples de referências continua direto. `ChecklistService` coordena publicação e autorização de usuário ativo, enquanto `ChecklistVersion` valida estrutura e produz fingerprint. A escrita JDBC mantém o lock do modelo para numerar publicações concorrentes. Inspeção permanece o fluxo `serviceorders`, com identidade de ordem e revisões preservadas; não há agregado duplicado chamado Inspection.

`domain` protege invariantes e transições com Java puro. `application` coordena regras, autorização e portas. `adapters/in` recebe HTTP, comandos de sincronização ou Kafka. `adapters/out` executa SQL e gera PDF. `configuration` conecta implementações. `api` é o contrato consumível por outro módulo. Pastas existem quando têm uma responsabilidade concreta.

Cadastros simples usam comandos e consultas diretos: não se inventa um agregado para cada tabela de referência. As projeções analíticas podem cruzar tabelas, em leitura, respeitando a frente histórica. Alterações complexas de ordens e tratamento passam por casos de uso. A selagem chama `NonconformityRegistration`, contrato público do proprietário da NC, dentro da mesma transação local. O módulo de NC escreve abertura, vínculo e histórico; o adaptador de conclusão escreve a revisão e outbox.

Os modelos explícitos, consumidores, invariantes e tabelas estão no [mapa de domínio](domain-modeling.md). `RevisionDetails` e outras projeções continuam representando a saída dos casos de uso. Não são entidades de persistência. `SyncService` coordena operações offline; `JdbcSyncStore` persiste dispositivos e recibos; `JsonOperationCodec` preserva o hash do protocolo v1.

No web, a continuidade da revisão existente usa contratos em `checklists/execucao/domain`, coordenação em `application/continuar.ts` e adaptadores IndexedDB/HTTP. A composição conecta esse fluxo à execução central; a apresentação não escreve no banco local nem monta comandos HTTP. Snapshot, fotos e operações compartilham uma transação e são segregados por ator/frente. O shell público usa service worker; respostas da API não entram nesse cache. Decisão, alternativas e limites em [ADR 008](adr/008-prepared-web-execution.md).

```mermaid
flowchart LR
  Client[Web ou APK] --> HTTP[Adaptadores HTTP]
  HTTP --> App[Casos de uso]
  App --> Domain[Domínio Java]
  App --> Ports[Portas]
  SQL[Adaptadores JDBC] -. implementam .-> Ports
  SQL --> PG[(PostgreSQL)]
  PG --> Relay[Relay da outbox]
  Relay --> Kafka[Kafka]
  Kafka --> Inbox[Consumidor com inbox]
  Inbox --> PG
  PDF[Adaptador PDFBox] -. implementa .-> Ports
```

Os fontes dos diagramas ficam em [architecture.mmd](diagrams/architecture.mmd) e [workflow.mmd](diagrams/workflow.mmd).

## Consistência

- Ordem de serviço tem identidade estável, frente histórica e versão. Cancelamento usa atualização condicional por versão.
- Revisão tem versão própria; respostas e evidências incrementam essa versão. Locks seguem ordem pai → revisão. Dois clientes com a mesma versão não podem sobrescrever o conteúdo.
- Checklist publicado e revisão selada têm proteção SQL contra alterações. Retificação cria nova revisão, com origem e motivo, copiando respostas/evidências e preservando as anteriores.
- Selagem, classificação de NC, vínculos e outbox são confirmados juntos. UUID da classificação identifica a NC. Reutilizá-lo em retificação exige a mesma ordem, item e classificação.
- Tratamento bloqueia a NC, exige versão atual e registra histórico/outbox na transação. Reprovação encerra o ciclo e permite outro; aprovação exige verificador diferente do executor.
- `TransactionRunner` usa transações JDBC com propagação `NESTED`. No sync, falha de negócio pode desfazer o comando até o savepoint e gravar o recibo de rejeição na transação externa. Falha técnica desfaz toda a operação e permite retry.

Preparação é conteúdo versionado de Execução (ADR 006). V23 conserva comandos/recibos, valores decimais exatos e horários declarados/centrais distintos. Gravação segue equipamento → ordem → revisão e audita atomicamente. Campos existentes entram no manifesto; ausência legada permanece ausente. Aplicabilidade obrigatória por modelo e reset de medidor seguem nos aceites residuais.

## Documento e evidências

PNG/JPEG são decodificados antes do aceite, limitados a 10 MB e 25 megapixels. SHA-256 é calculado no servidor. Para o MVP, bytes ficam em `bytea`: a gravação participa da mesma transação. Object storage e upload multipart resumível são evolução, não uma dependência disfarçada.

A retirada de uma foto exige rascunho, versão corrente, motivo e ator autorizado. V21 mantém os bytes e registra evidencia_removida, versão e auditoria na mesma transação. Consultas ativas e manifesto excluem a foto retirada; download retorna 404. Replay recupera o recibo original, sem incorporar alterações posteriores. Outra imagem usa novo UUID; revisão selada não admite retirada.

O manifesto usa campos UTF-8 com comprimento explícito e ordenação estável. O PDF usa o manifesto selado, exige confirmação, tem hash próprio e é persistido uma vez por revisão/template. Não representa assinatura com certificado digital. Caracteres fora da fonte PDF aparecem como código Unicode explícito, preservando a informação sem substituição silenciosa.

Agenda exige execução concluída e PDF da revisão corrente confirmada para registrar atendimento. `OrderScheduling` comprova equipamento/frente/responsável/checklist; `RevisionReports` fornece o documento persistido pelo proprietário. A programação preserva `relatorio_id`, sem substituir o documento por efeito de retificação posterior. Novos atendimentos, histórico e outbox compartilham a transação; V20 protege também escrita direta. Atendimentos legados não recebem PDF inventado por backfill.

## Segurança

JWT validado pelo Resource Server; emissor/JWK configurado no ambiente. Escopos delimitam operações e o usuário local ativo delimita frentes. Lista, detalhe, imagens, documentos, agenda, indicadores e replay revalidam contexto. O APK nunca acessa PostgreSQL diretamente. A API é stateless, portanto CSRF está desabilitado para autenticação Bearer; cookies de sessão não são usados.

Os testes HTTP usam `jwt()` para exercitar autorização. Não comprovam a configuração de um emissor externo ou a assinatura de tokens reais. Validar issuer, audience esperada e TLS na implantação; audience deve ser configurada para a API no provedor/validador do ambiente.

## Decisões que reduzem complexidade

Uma categoria por modelo de checklist atende ao contrato atual. Classificação de NC é enviada na selagem, evitando uma tabela de rascunho sem consumidor no servidor. Não há microserviços, repositório genérico, cache analítico, CQRS com banco separado ou controller genérico. O modelo alvo expandido não é uma ordem para criar todas as suas tabelas.

## Documentação HTTP

springdoc-openapi gera a especificação e o Swagger UI a partir dos adaptadores HTTP. Anotações de documentação permanecem nos controllers; domínio e aplicação não dependem da biblioteca. Configuração, Bearer e health público são definidos em `OpenApiConfiguration`. Ver [guia](swagger-guide.md).

Consultas HTTP usam records explícitos dos adaptadores proprietários. Mapas SQL internos são convertidos na borda com o ObjectMapper configurado, sem introduzir Jackson no núcleo. `ApiError` é o contrato comum de transporte para advice MVC e handlers de segurança; inclui erros por campo sem valores submetidos. A listagem de NC aplica frente histórica e filtros antes de paginar e recupera o ciclo aberto em consulta SQL, sem carregar o agregado de escrita.

A comprovação da correção pertence a Nonconformities e aponta a um único ciclo. V31 guarda bytes, hash, ator e instante; ação/arquivo/justificativa são congelados ao submeter. A verificação técnica de imagem é compartilhada por inspeções e correções em ImageVerification, preservando os validadores e a persistência de cada proprietário. Material de uma tentativa reprovada continua consultável após tentativas seguintes.

A E6 separa três conceitos: ocorrência em resposta/revisão (projeção de Execução), NC/ciclo e vínculo de reinspeção (Tratamento), e decisão humana de uso (Frota). Reinspeção conforme não encerra NC automaticamente; aprovação independente não libera equipamento. V32 preserva a decisão e versões dos impedimentos conhecidos, sem backfill fictício, e V33 preserva a resposta conforme vinculada. Novos impedimentos, fundamento superado ou baixa posterior mantêm bloqueio até nova decisão quando aplicável. Interface conserva UUID/carga da decisão por ator/frente/equipamento antes do envio, inclusive após perda de ACK e recarga. Contratos Java e exceções de leitura SQL estão inventariados em context-map.md.

## União da interface na Feature 006

`frontend/src` é a única árvore React produtiva. A 006 incorpora os refinamentos de apresentação da 004 sobre os casos de uso, contratos, rotas, permissões, notificações e continuidade da 005; não altera Java nem migrations. `components/interaction/SwipeRow` é compartilhado por agenda e registros. Preferências de ocultação pertencem à consulta de registros, com aplicação e adaptador de sessão próprios, compostos em `app/composicao`; o logout limpa somente essas preferências. Radar mantém origem demonstrativa visível. Decisões por conflito e validação em [Feature 006](../specs/006-merge-features/spec.md).
