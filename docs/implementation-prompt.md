> Decisao posterior aceita em 09/12/2026: para o radar, preservar as formulas do frontend conforme [ADR 003](adr/003-radar-frontend-formulas.md): MTBF/MTTR por falhas resolvidas, disponibilidade percentual e R(t) exponencial, com totais mensais declarados centrais. As propostas por intervalos abaixo permanecem alternativas futuras, sem substituir esse contrato.

> Documento de contexto e alvo expandido. A aplicação em `br` já implementa o núcleo operacional. Para contratos executáveis e diferenças deliberadas, leia [features](features.md), [arquitetura](architecture.md), [API](api-guide.md) e [modelo aplicado](database/applied-model.dbml). Não interpretar exemplos de tabelas/capacidades futuras como migrations concluídas. Arquivos, classes e pacotes usam inglês; ServiceOrder é ordem de serviço.

# Superprompt — backend FLAPA em Spring Boot

## 1. Como usar e missão do agente

Copie este documento para o novo repositório como contexto inicial do agente de desenvolvimento. Ele estabelece o produto, as regras, os algoritmos e o desenho alvo. Implemente funcionalidades completas por etapas, mantendo rastreabilidade entre especificação, regra, contrato, migration e teste.

O arquivo pronto para orientar o agente está em [AGENTS.md para Spring Boot](../AGENTS.md). Copie-o para a raiz do novo repositório como `AGENTS.md` e mantenha este superprompt em `docs/implementation-prompt.md`. O AGENTS.md contém o fluxo TDD, critérios contra código desnecessário, fronteiras DDD e aceites das features F01–F08. Este documento concentra as regras e algoritmos detalhados. Depois de copiar o modelo, substitua o link desta frase por `../AGENTS.md` no novo repositório.

Você é responsável por construir o backend FLAPA em Java/Spring Boot como monólito modular, com Clean Architecture, DDD, segregação de responsabilidades e TDD. Técnicos inspecionam máquinas pesadas e caminhões em frentes de trabalho usando um APK em tablets e celulares, inclusive offline. Supervisores atribuem não conformidades, manutenção registra intervenções e outro profissional verifica a correção. O sistema preserva o conteúdo confirmado, seus anexos, relatórios e histórico.

O APK consome uma API HTTPS. O backend aplica autorização, regras e transações do banco central. O aplicativo mantém banco local e arquivos privados. Indicadores compartilhados usam fatos recebidos e aceitos pelo servidor. Kafka transporta eventos para o processamento de notificações.

O levantamento do sistema anterior analisou main 7f8e3ee e integração 69cf3ce. O frontend mistura exemplos, armazenamento local e integração parcial de revisão/evidência. Este documento especifica o alvo para superar essas lacunas. MTBF e MTTR são capacidades propostas, pois a análise anterior encontrou apenas a especificação de tempo até conclusão da NC.

Antes de implementar, examine o repositório e registre decisões pendentes. Avance com escolhas técnicas reversíveis. Valide com a FLAPA critérios de falha, autorização operacional, retenção e significado da confirmação documental.

## 2. Decisões propostas para o novo repositório

| Tema | Direção |
|---|---|
| Java e build | Java 25 no backend, Maven Wrapper e Spring Boot estável com compatibilidade oficial com Java 25. Fixar versões efetivas e dependências pelo BOM. |
| Banco | PostgreSQL proposto, Flyway e validação do schema pelo ORM. Confirmar o motor antes de importar dados. |
| API | Spring MVC, JSON, OpenAPI, paginação e erros padronizados. |
| Identidade | Spring Security e, para o APK, OIDC Authorization Code com PKCE. Escolher provedor em ADR. |
| Persistência | JPA/JDBC em adaptadores, SQL explícito para constraints e consultas complexas. |
| Arquivos | Objetos privados e metadados/vínculos no PostgreSQL. |
| Mensageria | Outbox transacional, Kafka, consumidor idempotente e entregas de notificação rastreáveis. |
| APK | Java ou Kotlin, com persistência local e trabalho de sincronização durável. Room e WorkManager são a proposta Android. Registrar a linguagem escolhida no projeto mobile. |
| Testes | JUnit, testes arquiteturais, contratos e integração com PostgreSQL/Kafka em containers. |
| Organização | Uma empresa com múltiplas frentes. Multitenancy exige especificação própria. |

A interface Android deve ler da fonte local persistida e coordenar atualizações com a rede. O agendamento de sincronização deve respeitar as restrições de execução e energia do Android. [Guia Android offline-first](https://developer.android.com/topic/architecture/data-layer/offline-first)

Configurar o backend com JDK 25 no desenvolvimento, CI e runtime, e alvo de compilação 25. Validar também plugins de testes, cobertura e análise de bytecode. A toolchain do APK é definida separadamente conforme Android Gradle Plugin e SDK adotados. [Compatibilidade Spring Boot](https://docs.spring.io/spring-boot/system-requirements.html)

## 3. Glossário e módulos

| Conceito | Significado |
|---|---|
| Equipamento | Ativo com UUID, frota, modelo e lotações históricas. |
| Frente | Contexto operacional e de autorização. |
| Checklist/versão | Identidade de formulário e conjunto publicado de perguntas/regras. |
| Ordem de serviço | Identidade de uma execução, eventualmente ligada a uma programação. |
| Revisão | Conteúdo de uma ordem de serviço. Retificação cria nova revisão. |
| Resposta | Condição e observação de um item numa revisão. |
| Anomalia preliminar | Classificação em rascunho que pode gerar NC na selagem. |
| NC | Não conformidade com origem, estado, responsável e tratamento. |
| Ciclo | Tentativa identificada de corrigir e verificar uma NC. |
| Falha | Perda de função confirmada segundo critério aprovado. NC pode existir sem falha funcional. |
| Evidência | Arquivo vinculado a resposta, NC ou intervenção. |
| Selagem | Congelamento de revisão validada e manifesto canônico. |
| Confirmação | Concordância autenticada com um hash específico. |
| ACK | Resultado durável reconhecido pelo servidor para uma operação. |

| Módulo | Propriedade e responsabilidade |
|---|---|
| acessos | Identidade vinculada ao provedor, perfis, permissões, frentes autorizadas e dispositivos. |
| equipamentos | Catálogos, frota, lotação e medições. |
| checklists | Modelos, versões, publicação, grupos e itens. |
| programacao | Reservas, horários, responsável e atendimento. |
| serviceorders | Ordem de serviço, revisão, respostas, anomalias e selagem. |
| evidencias | Upload, verificação de bytes e vínculo autorizado. |
| ocorrencias | NC, ciclos, ações, verificação e histórico. |
| documentos | Manifesto, confirmação, PDF e verificação documental. |
| sincronizacao | Idempotência, dependências, cursores e conflitos. |
| notificacoes | Destinatários, preferências, caixa de entrada e entregas. |
| indicadores | Consultas autorizadas, fórmulas e detalhamento dos resultados. |
| confiabilidade | Falhas e tempos operacionais/reparo para MTBF e MTTR. |
| auditoria | Eventos de ações sensíveis e consulta autorizada da trilha. |
| plataforma | Configuração, transações, relógio, outbox e observabilidade técnica. |

Cada módulo escreve suas próprias tabelas. Outros módulos usam seu contrato Java público. Indicadores podem consultar views/SQL entre módulos por contrato documentado. Escritas cruzadas passam pelos casos de uso dos proprietários.

## 4. Monólito modular, Clean Architecture e DDD

Um executável Spring Boot hospeda os módulos. Comunicação interna usa contratos Java. Uma transação local pode coordenar selagem, NC, auditoria e outbox, com limite explícito e teste de atomicidade.

```text
src/main/java/br/com/flapa/
  bootstrap/
  serviceorders/
    api/                 contratos Java públicos
    domain/              agregados, entidades, objetos de valor e eventos
    application/         comandos, consultas, casos de uso e portas
    adapters/
      in/http/           controllers e DTOs
      out/persistence/   entidades JPA e repositórios
      out/modules/       integração com contratos de outros módulos
    configuration/
  ocorrencias/...
  sincronizacao/...
  notificacoes/...
src/main/resources/db/migration/
src/test/java/
specs/
docs/adr/
```

O domínio usa Java puro. Agregados encapsulam invariantes e transições. Objetos de valor representam condição, intervalo e medição. Controllers tratam formato e identidade e acionam casos de uso. A aplicação coordena autorização contextual, repositórios, domínio e eventos. Adaptadores traduzem detalhes de banco, HTTP, Kafka e arquivos.

Configure transações em composição/decoradores externos para preservar a independência do núcleo. Entidades JPA ficam nos adaptadores. DTOs HTTP não entram no domínio. Referências entre agregados usam IDs. Repositórios de escrita trabalham por agregado. Consultas podem retornar projeções diretamente.

```mermaid
flowchart LR
  APK[APK e Room] --> HTTP[Adaptador HTTP]
  WEB[Frontend web] --> HTTP
  HTTP --> APP[Casos de uso]
  APP --> DOM[Domínio]
  APP --> PORT[Portas]
  PAD[Adaptador de persistência] -. implementa .-> PORT
  OAD[Adaptador de objetos] -. implementa .-> PORT
  PAD --> DB[(PostgreSQL)]
  OAD --> OBJ[(Arquivos privados)]
  DB --> RELAY[Publicador outbox]
  RELAY --> K[Kafka]
  K --> N[Consumidor de notificações]
  N --> DB
  N --> PUSH[Provedor de push]
```

### Regras de código limpo

- Usar nomes do glossário e métodos com responsabilidade observável.
- Modelar nulabilidade, decimal, instante e enum de forma explícita.
- Injetar Clock e gerador de IDs onde o determinismo for necessário.
- Exceções de negócio possuem código estável. O adaptador HTTP traduz o resultado.
- Distinguir conflito, indisponibilidade, validação e ausência. Preservar a causa técnica em logs seguros.
- Validar formatos na borda e invariantes no agregado.
- Extrair abstrações quando houver comportamento compartilhado real. Evitar serviços genéricos que escondam decisões.
- Comentar motivos e restrições difíceis de deduzir.
- Revisar concorrência, rollback, autoria, consultas N+1 e limites de entrada.
- Testar a direção das dependências e impedir imports de Spring/JPA/HTTP/Kafka no domínio.

Antes de criar função, interface, classe ou dependência, identificar a regra atendida e o consumidor. Wrapper precisa cumprir responsabilidade concreta, como tradução, transação ou observabilidade. Uma porta com uma implementação pode ser necessária pela fronteira que representa. Função com um consumidor pode tornar uma regra mais clara. Avaliar responsabilidade e clareza sem metas artificiais de quantidade de arquivos.

Pesquisar consumidores antes de remover código, considerando injeção, reflexão, serialização e contratos externos. Remover auxiliares que ficaram sem uso. Evitar abstrações criadas por expectativa futura e serviços genéricos que concentrem decisões de domínio.

## 5. Regras de negócio

### RB01 — Autorização

Verificar usuário ativo, ação permitida e frente em todo comando, lista, detalhe, arquivo, sincronização e indicador. Extrair ator da autenticação. Dispositivo pertence a usuário e pode ser revogado. Perfis iniciais propostos são administrador, supervisor, técnico, manutenção e consulta.

Equipamento usa lotação corrente para acesso operacional. Ordem de serviço fixa frente histórica no início aceito pelo servidor. NC e documento herdam o contexto da revisão de origem. Transferência preserva execuções anteriores. Recebimento de operação criada offline revalida escopo e frente.

### RB02 — Frota e lotação

Normalizar frota, placa e patrimônio conforme política única e proteger unicidade no banco. Identificadores opcionais ausentes usam NULL. Modelo pertence a fabricante e categoria. Categoria define medições aplicáveis. Baixa preserva histórico.

Transferir sob lock do equipamento, encerrando lotação e criando outra na mesma transação. Intervalos são [início, fim). Proibir sobreposição histórica. Frente corrente deriva da lotação aberta.

### RB03 — Checklist

Modelo associa categorias. Número de versão é único por modelo. Publicação exige grupos/itens válidos, códigos e ordens consistentes. A proposta inicial permite uma versão corrente publicada por modelo. Publicar a próxima arquiva a anterior. Conteúdo publicado é imutável. Execuções iniciadas preservam sua versão.

Item define obrigatório, permite NA, exige observação em NC e exige evidência em NC. Código é único por versão e ordem por grupo. Perguntas e critérios precisam de validação FLAPA.

### RB04 — Agenda

Reservar equipamento ativo, checklist publicado elegível e técnico autorizado. Preservar inicialmente início futuro e duração inteira de 5–480 minutos, sujeitos ao aceite do piloto. Separar fim reservado e prazo de execução.

Dois intervalos conflitam se início A < fim B e início B < fim A para o mesmo equipamento ou técnico em reservas ativas. Proteger disputa concorrente com exclusão PostgreSQL ou bloqueio estável dos recursos com testes. Cancelar exige motivo. Atendimento usa programação vinculada à ordem de serviço e unicidade desse vínculo.

### RB05 — Execução

Criar UUIDs estáveis, ordem de serviço e revisão inicial. Fixar versão, técnico, frente, medições e retrato cadastral. Permitir no máximo um rascunho aberto por ordem de serviço.

Salvar lote atomicamente com versão-base. Cada item deve pertencer à versão da revisão. NA exige permissão do item. Pendências e progresso são calculados separadamente. Anomalias preliminares possuem UUID para deduplicação. Medições são não negativas. Regressão de horímetro exige troca/ajuste justificado e segmentação da medição.

### RB06 — Evidências

Criar intenção de upload identificada. Verificar bytes, tamanho, tipo aceito e hash no servidor. Estados são PENDENTE, RECEBIDO, VERIFICADO ou REJEITADO. Chave de objeto é única. Bytes verificados são imutáveis.

Evidência tem exatamente um alvo autorizado. Selagem exige arquivos obrigatórios verificados. Upload interrompido pode reiniciar pela intenção de upload. Limpeza de temporários verifica referências e expiração. Download revalida acesso e usa URL temporária ou streaming autenticado.

### RB07 — Selagem, confirmação e retificação

Validar respostas, NA, observações, evidências e classificações. Congelar snapshot e manifesto versionado. Definir campos, ordenação, decimal, UTC, opcionais e UTF-8. APK e servidor usam os mesmos vetores de teste de canonicalização.

Sob lock da ordem de serviço/revisão, conferir versão-base, gerar hash, selar, materializar NCs, relacionar NCs existentes, registrar auditoria e outbox na mesma transação. Reenvio idempotente recupera o resultado anterior.

Confirmação registra usuário, papel, intenção, hash e horários de dispositivo/recebimento. Offline registra intenção pendente. Mudança do conteúdo canônico no servidor exige nova concordância.

Retificação exige origem e motivo. Criar nova revisão mantendo a versão do checklist no MVP. Preservar revisão, anexos e PDF anteriores. Reutilizar NC existente somente da mesma ordem de serviço e item compatível.

### RB08 — NC e tratamento

NC nasce de resposta NC de revisão selada, com componente, defeito, descrição, criticidade e possível impedimento. Uma resposta pode gerar várias NCs. Atribuir exige pessoa autorizada. Ações pertencem a ciclos de tratamento.

Submissão exige ações e evidências previstas concluídas. Congelar ações do ciclo submetido. Verificador deve ser diferente do executor da intervenção avaliada. Aprovação conclui a NC. Reprovação preserva decisão e inicia outro ciclo. Reabertura exige motivo e nova tentativa. Cancelamento exige permissão e motivo. Resolver NC não concede autorização operacional de uso.

```mermaid
stateDiagram-v2
  [*] --> ABERTA
  ABERTA --> ATRIBUIDA: atribuir
  ATRIBUIDA --> EM_TRATAMENTO: iniciar ciclo
  EM_TRATAMENTO --> AGUARDANDO_VERIFICACAO: submeter
  AGUARDANDO_VERIFICACAO --> CONCLUIDA: aprovar
  AGUARDANDO_VERIFICACAO --> EM_TRATAMENTO: reprovar e criar ciclo
  CONCLUIDA --> ABERTA: reabrir
  ABERTA --> CANCELADA: cancelar
  ATRIBUIDA --> CANCELADA: cancelar
  EM_TRATAMENTO --> CANCELADA: cancelar
  AGUARDANDO_VERIFICACAO --> CANCELADA: cancelar
```

Reatribuição e mudança de prazo são comandos próprios, com versão e histórico. Encaminhamento à autoridade registra destinatário, motivo, autor e instante. Entrega da notificação possui rastreamento próprio.

### RB09 — Relatório

Gerar PDF de revisão selada e snapshot documental definido. Chave de geração inclui revisão, template e fingerprint de insumos exibidos. Solicitação repetida retorna emissão existente.

Renderização ocorre fora de transação longa. Persistir job, tentativas e resultado para recuperação. Guardar bytes e hash. Atualizar situação documental exige nova emissão. Confirmação continua vinculada ao conteúdo confirmado.

### RB10 — Auditoria

Auditar no instante da escrita, com ator, correlação, entidade, ação e dados mínimos. Eventos são anexados. Ação técnica usa identidade de sistema. Senhas, tokens e bytes de arquivos ficam fora da trilha. Alterações cadastrais preservam snapshots históricos.

## 6. Modelo alvo em 3FN

Para cada dependência funcional não trivial X → A, a 3FN exige X superchave ou A participante de chave candidata. UUID não elimina dependências transitivas. Para cada tabela final, documentar dependências, chaves candidatas, cardinalidades e nulabilidade.

PK padrão é id UUID, salvo associações com chave composta indicada. Usar timestamptz/UTC e numeric para medições. Proteger FKs e preservar registros históricos.

| Contexto | Relações propostas |
|---|---|
| Acesso | usuario(id, identidade_externa única, nome, email_normalizado único, ativo), perfil(id, codigo único), permissao(id, codigo único), usuario_perfil(usuario_id, perfil_id), perfil_permissao(perfil_id, permissao_id), usuario_frente(usuario_id, frente_id). Pares são PKs das associações. |
| Frota | frente(id, codigo único, nome, ativo), fabricante(id, nome_normalizado único), categoria(id, nome, usa_horimetro, usa_quilometragem), modelo(id, fabricante_id, categoria_id, nome), equipamento(id, modelo_id, frota única, placa/patrimonio opcionais únicos, qr_token único, ativo). |
| Lotação | lotacao(id, equipamento_id, frente_id, inicio, fim, registrado_por_id). |
| Checklist | tipo_ordem_servico(id, nome), modelo_checklist(id, tipo_id, nome, ativo), checklist_categoria(modelo_id, categoria_id), versao_checklist(id, modelo_id, numero, estado, criada_por_id, publicada_em), grupo(id, versao_id, titulo, ordem), item(id, grupo_id, codigo, ordem, descricao, regras). |
| Execução | programacao(id, equipamento_id, versao_id, responsavel_id, operador_id opcional, inicio_reserva, fim_reserva, prazo, estado), ordem_servico(id, equipamento_id, programacao_id único opcional, codigo único, criada_por_id, cancelamento), revisao(id, ordem_servico_id, numero, versao_id, técnico_id, frente_id, origem_id opcional, motivo, estado, versao_lock, horarios, medicoes), resposta(id, revisao_id, item_id, condicao, observacao, respondida_em). |
| Anomalia | anomalia_rascunho(id, resposta_id, componente_id, tipo_defeito_id, descricao, criticidade, nc_existente_id opcional). |
| NC | componente(id, nome), tipo_defeito(id, nome), nc(id, resposta_origem_id, anomalia_origem_id opcional única, codigo único, componente_id, tipo_defeito_id, descricao, criticidade, estado, responsavel_id, prazo, possivel_impedimento, exige_manutencao, aberta_em, concluida_em, versao_lock), ocorrencia_revisao(nc_id, resposta_id). |
| Tratamento | ciclo_tratamento(id, nc_id, numero, iniciado_em, submetido_em, encerrado_em), acao_corretiva(id, ciclo_id, executor_id, descricao, iniciada_em, concluida_em), validacao_correcao(id, ciclo_id único, validador_id, resultado, observacao, validada_em), historico_nc(id, nc_id, ator_id, acao, ocorrido_em, detalhes). |
| Arquivos | arquivo(id, chave_objeto única, nome_original, mime, tamanho, sha256, estado, enviado_por_id), evidencia(id, arquivo_id único, resposta_id opcional, nc_id opcional, acao_id opcional, capturada_em, legenda). |
| Documentos | manifesto_revisao(revisao_id PK/FK, versao_formato, conteudo_canonico, sha256), validacao_ordem_servico(id, revisao_id, validador_id, resultado, instante), relatorio(id, revisao_id, arquivo_id único, template, chave_geracao única, fingerprint, gerado_em). |
| Confirmação | confirmacao_manifesto(id, revisao_id, signatario_id, metodo, hash_alvo, intencao, instante_dispositivo, recebida_em), assinatura_pdf(id, relatorio_id, signatario_id, metodo, hash_alvo, recebida_em), verificacao_manifesto(id, confirmacao_id, resultado, instante), verificacao_pdf(id, assinatura_id, resultado, instante). |
| Offline | dispositivo(id, usuario_id, identificador único, revogado_em), operacao_sync(id, dispositivo_id, chave, hash_payload, tipo, agregado_id, versao_base, estado, resultado, recebida_em), conflito_sync(id, operacao_id único, versao_servidor, snapshot, resolucao). |
| Mensageria | outbox(id, tipo, schema_version, agregado_id, agregado_version, payload, criado_em, publicado_em, tentativas), inbox_consumidor(consumidor, evento_id, processado_em), com chave composta consumidor/evento. |
| Notificação | notificacao(id, evento_id, destinatario_id, tipo, criada_em, lida_em), entrega_notificacao(id, notificacao_id, canal, estado, tentativas, proxima_tentativa, referencia_provedor), dispositivo_push(id, dispositivo_id, token protegido, ativo). |
| Auditoria | auditoria(id, ator_id opcional, entidade, entidade_id, acao, correlacao_id, ocorrido_em, dados). |
| Confiabilidade | falha(id, equipamento_id, inicio, restabelecida_em, classificacao, confirmada_por_id), falha_nc(falha_id, nc_id), intervalo_operacao(id, equipamento_id, inicio, fim, fonte), intervalo_reparo(id, falha_id, inicio, fim, executor_id). |

### Alterações de normalização e garantias

1. Remover versao_checklist_id de resposta. Derivar pela revisão. Constraint trigger compara revisão → versão e item → grupo → versão. Validar também no caso de uso.
2. Remover versao_id de item. Derivar pelo grupo. Código único por versão exige trigger que bloqueie a versão antes de verificar duplicata. UNIQUE(grupo_id, ordem) continua declarativa.
3. Toda edição estrutural bloqueia a versão. Triggers abrangem INSERT/UPDATE/DELETE de descendentes e impedem alteração publicada, inclusive escrita direta.
4. Remover frente_atual_id de equipamento. Índice parcial de uma lotação aberta e exclusão de intervalos protegem a fonte corrente.
5. Separar confirmação de manifesto e assinatura de PDF. Assinatura PDF deriva a revisão pelo relatório, eliminando repetição condicional.
6. Ação deriva NC pelo ciclo. Validação aponta ao ciclo e seus insumos congelados. Um ciclo reprovado permanece preservado.
7. Anomalias consultáveis usam relação tipada. Manifesto, auditoria e envelopes versionados podem usar JSON como fatos históricos/documentais.
8. Estado atual e histórico são materializações de tempos diferentes. Documentar redundância temporal, atualização atômica e reconciliação. Normalização por relação não elimina automaticamente redundância entre eventos e projeções.
9. Preservar retrato cadastral em artefato versionado da revisão. Ele representa o cadastro observado naquele instante. Atualizações do cadastro corrente não o reescrevem.

Constraints adicionais incluem UNIQUE(revisao_id, item_id), UNIQUE(ordem_servico_id, numero), UNIQUE(modelo_id, numero), UNIQUE(nc_id, numero do ciclo), UNIQUE(dispositivo_id, chave), exatamente um alvo de evidência, intervalos válidos, números positivos e um rascunho por ordem de serviço.

```mermaid
erDiagram
  MODELO ||--o{ EQUIPAMENTO : classifica
  EQUIPAMENTO ||--o{ LOTACAO : possui
  FRENTE ||--o{ LOTACAO : recebe
  MODELO_CHECKLIST ||--o{ VERSAO : versiona
  VERSAO ||--o{ GRUPO : organiza
  GRUPO ||--o{ ITEM : contem
  EQUIPAMENTO ||--o{ INSPECAO : recebe
  INSPECAO ||--o{ REVISAO : preserva
  VERSAO ||--o{ REVISAO : orienta
  REVISAO ||--o{ RESPOSTA : registra
  ITEM ||--o{ RESPOSTA : responde
  RESPOSTA ||--o{ NC : origina
  NC ||--o{ CICLO : trata
  CICLO ||--o{ ACAO : executa
  CICLO ||--o| VALIDACAO : avalia
  REVISAO ||--o{ RELATORIO : documenta
  REVISAO ||--o| MANIFESTO : congela
```

Diagrama das relações centrais. A tabela acima inclui os demais contextos.

## 7. Algoritmos de negócio

### A01 — Salvar lote

```text
autenticar e autorizar
abrir transação
bloquear ordem de serviço e revisão na ordem global definida
comparar versão-base com versão corrente
validar rascunho e pertencimento de todos os itens
validar condições e classificações
persistir lote inteiro
incrementar versão uma vez
registrar auditoria e mudanças para sincronização
commit e retornar nova versão/pendências
```

Falha de um item desfaz todo o lote. Conflito retorna 409. Autorização negada não expõe snapshot fora do escopo.

### A02 — Pendências e progresso

Exigir resposta quando obrigatória. Rejeitar NA proibido. Em NC, exigir observação e arquivo verificado conforme regra. Antes da selagem, exigir classificação das anomalias. Progresso = respondidos/total. Checklist vazio é bloqueado na publicação. Sem total válido, razão é null.

### A03 — Materialização de NC

Cada anomalia nova gera uma NC protegida por unicidade de anomalia_origem_id. Anomalia ligada a NC existente exige mesma ordem de serviço/item. Inserir ocorrência por revisão com par único. Duas anomalias da mesma resposta podem produzir duas NCs.

### A04 — Histórico

Estado em T usa último evento até T ou intervalos de vigência. Situação atual de itens de um período usa estado corrente e informa apurado_em. Identidade é UUID. Nome e frente corrente não substituem identidade e frente histórica.

### A05 — Integridade documental

Canonicalizar campos explícitos de negócio e hashes de anexos. Excluir metadados de transporte mutáveis. SHA-256 é calculado sobre bytes canônicos UTF-8. Fixtures devem comprovar o mesmo resultado no APK e no servidor. Autoria depende da identidade e do ato de confirmação registrado.

## 8. APK e sincronização offline

### Preparação e gravação local

Após login online, registrar dispositivo e baixar equipamentos/frentes autorizadas, versões publicadas completas, catálogos e programações. Mostrar a data da atualização. Cada edição grava dados e operação pendente numa transação Room. Fotos são copiadas para armazenamento privado persistente antes de confirmar captura.

Separar armazenamento por usuário. Troca de conta preserva a propriedade dos rascunhos. Definir prazo de autorização offline e política de aparelhos compartilhados. A revogação central passa a ser conhecida no próximo contato e é aplicada no recebimento.

WorkManager executa trabalho único com restrição de rede e backoff. O botão sincronizar usa o mesmo coordenador. Lease expirável recupera operações presas em ENVIANDO após interrupção. Estados locais são PENDENTE, ENVIANDO, CONFIRMADA, CONFLITO e REJEITADA.

### Contrato de operação

```json
{
  "protocolo_versao": 1,
  "dispositivo_id": "uuid",
  "operacoes": [{
    "operacao_id": "uuid",
    "agregado_id": "uuid",
    "tipo": "SALVAR_RESPOSTAS",
    "versao_base": 3,
    "depende_de": [],
    "ocorrida_em_dispositivo": "2026-12-05T15:00:00-03:00",
    "payload": {"respostas": []}
  }]
}
```

Servidor calcula hash canônico do pedido. Mesma chave/conteúdo retorna o resultado anterior. Mesma chave e conteúdo diferente geram conflito de idempotência. Revalidar identidade e dispositivo inclusive ao consultar ACK anterior.

Cada operação é atômica. Lote pode ter resultados mistos identificados individualmente. ACK persistido inclui estado, IDs, versão resultante, horário central e erro quando existir.

Operações sequenciais do mesmo agregado referenciam a anterior. O servidor usa a versão resultante da dependência como versão esperada e compara com o estado corrente, detectando mudanças de terceiros. Após primeiro envio, corpo da operação é imutável. Correção gera nova chave.

```text
validar sessão, dispositivo, limites e schema
abrir transação
obter/criar operação com chave única
se terminal e hash igual, recuperar resultado autorizado
se dependência pendente, devolver aguardando dependência
bloquear agregado e comparar versão
se conflito, persistir conflito e resultado sem mutação
senão executar caso de uso compartilhado com a API online
persistir resultado, auditoria, outbox e feed
commit
enviar ACK
```

Queda após commit e antes do ACK é resolvida pelo reenvio. Erro transitório permite retry. Rejeição de regra exige correção. Conflito oferece descarte autorizado, preservação dos rascunhos ou reaplicação explícita sobre versão corrente. Revisão selada exige retificação.

Ordem durável das dependências é ordem de serviço/revisão → respostas → upload verificado → vínculo de evidência → selagem → confirmação. Apagar arquivo local exige ACK adequado, política de cache e ausência de uso por operação pendente.

### Download e cursores

Bootstrap entrega snapshot autorizado e cursor coerentes. Changes retorna páginas, versões e tombstones. APK aplica página e cursor numa transação local. Alteração recebida que atinge dados locais pendentes passa por reconciliação.

A posição do feed deve respeitar publicação comprometida. Sequência alocada antes do commit pode saltar transação atrasada. Proposta inicial é publicador serializado de eventos já comprometidos, com backlog durável e deduplicação. Bootstrap deve abranger o backlog e aceitar replay idempotente. Testar transação lenta, paginação concorrente e reinício do publicador.

Mudança de escopo invalida cache autorizado. Cursor expirado exige bootstrap mantendo operações locais. Tombstones e resultados idempotentes têm retenção compatível com a janela offline suportada.

```mermaid
sequenceDiagram
  participant U as Técnico
  participant L as APK e Room
  participant A as API
  participant D as PostgreSQL
  U->>L: Responder e fotografar offline
  L->>L: Persistir conteúdo e fila
  L->>A: Operação com UUID e versão
  A->>D: Validar e aplicar atomicamente
  D-->>A: Resultado persistido
  A-->>L: ACK
  L->>L: Marcar confirmada
  L->>A: Repetir mesma operação
  A->>D: Recuperar resultado
  A-->>L: Mesmo ACK
```

## 9. Kafka e notificações

Eventos incluem NcAberta, NcAtribuida, CorrecaoSubmetida, CorrecaoReprovada, NcConcluida, EncaminhamentoSolicitado, RelatorioDisponivel e PrazoVencido.

Gravar negócio e outbox numa transação PostgreSQL. Publicador envia e marca publicado após confirmação. Queda entre envio e marcação pode repetir publicação. Consumidor deduplica por evento_id. A combinação banco/broker/provedor exige tratamento próprio de falhas, mesmo usando produtor idempotente e transações Kafka. [Design Kafka](https://kafka.apache.org/40/design/design/) [Spring Kafka Transactions](https://docs.spring.io/spring-kafka/reference/kafka/transactions.html)

```json
{
  "evento_id": "uuid",
  "tipo": "NcAtribuida",
  "schema_version": 1,
  "agregado_id": "uuid-da-nc",
  "agregado_version": 8,
  "ocorrido_em": "2026-12-05T18:00:00Z",
  "correlacao_id": "uuid",
  "dados": {"responsavel_id": "uuid"}
}
```

Tópico proposto é flapa.notificacoes.eventos.v1 e chave é agregado_id. Preservar ordem por agregado também no relay. Dois workers não podem publicar versões desse agregado em ordem invertida. Consumidor valida versão e trata eventos atrasados. Mudança incompatível exige evolução explícita de schema.

Consumidor insere inbox e notificação na mesma transação, com UNIQUE(evento_id, destinatario_id). Cria entregas únicas por notificação/canal. Offset é confirmado após commit. Worker separado envia push e registra resultado e próxima tentativa.

Push contém ID e informação mínima. APK busca detalhe autenticado e deduplica pelo ID. Verificar escopo atual antes de entregar e ao abrir. Lida exige ação do usuário. Aceita pelo provedor e lida são estados distintos.

Retentar com backoff exponencial e jitter. Falhas persistentes seguem para DLQ, alerta e replay preservando evento_id. Resultado ambíguo do provedor pode causar retry. Usar idempotência do provedor quando disponível e deduplicação no APK.

PrazoVencido é único por NC, versão do prazo e lembrete. Reagendamento/fechamento invalidam lembretes obsoletos. Kafka indisponível mantém outbox pendente e permite concluir comandos cujo commit central ocorreu.

## 10. Indicadores e análise de dados

Cada resposta inclui formula_versao, filtros, apurado_em, unidade, amostra, numerador, denominador e detalhamento. Intervalo é [inicio, fim), com dias de America/Sao_Paulo convertidos a UTC. Razões retornam decimal entre 0 e 1. Média/razão sem amostra retorna null.

População de concluídas é ordens de serviço não canceladas cuja primeira selagem ocorreu no período. Usar última revisão selada até apurado_em. Retificação mantém a primeira data de conclusão e não duplica ordens de serviço.

| Código | Fórmula |
|---|---|
| IND01 | Concluídas = contagem distinta da população. Série por primeira selagem. |
| IND02 | Com NC = ordens de serviço com ao menos uma resposta NC na revisão selecionada. Proporção = com NC/concluídas. |
| IND03 | Conformidade = CONFORME/(CONFORME + NAO_CONFORME). Excluir NA e ausentes. |
| IND04 | Pendências = NCs abertas, atribuídas, em tratamento ou aguardando verificação no instante atual. Data de abertura é filtro opcional separado. |
| IND05 | Críticas = pendências CRITICA. Priorizar por criticidade, prazo nulo por último e ID. |
| IND06 | Atrasadas = pendências com prazo < apurado_em. Contar sem prazo separadamente. |
| IND07 | Tempo até conclusão = média de concluida_em − aberta_em das NCs atualmente concluídas no período. Reabertas saem até nova conclusão. |
| IND08 | Correção por coorte = NCs abertas no período e concluídas em apurado_em / NCs abertas no período e não canceladas. |
| IND09 | Análise por coorte = NCs da coorte com evento de início de tratamento / total da coorte. Critério proposto a validar. |
| IND10 | Ranking = NCs distintas abertas no período por equipamento, excluídas canceladas. Ordem por contagem e frota. |
| IND11 | Agenda por início da reserva. Atendimento via programacao_id. Não executada vencida exige prazo passado e ausência de atendimento. |
| IND12 | Panorama une agenda pendente, execução e validação pendente por IDs e instantes reais. |
| IND13 | Histórico reconstrói estados/intervalos por eventos do servidor. |
| IND14 | Produtividade conta ordens de serviço por técnico da primeira selagem. Top 3 aplica desempate estável. |
| IND15 | Recorrência descritiva conta NCs distintas por equipamento/componente/defeito numa janela e limiar informados. |

Proteger contra multiplicação por joins de anexos/ações com EXISTS, subconsultas ou contagem distinta adequada. Usar consulta consistente ou snapshot transacional para combinar métricas. Agrupamento diário/semanal preserva timezone e fórmula.

Aceite numérico — duas ordens de serviço, uma com NC, quatro respostas conformes, duas NC e uma NA resultam em duas concluídas, 50% com NC e conformidade 4/6. Três fotos da mesma resposta preservam esses valores.

### MTBF e MTTR

Habilitar após coleta de falhas, operação e reparo. Base incompleta retorna INDISPONIVEL com motivo e cobertura.

MTBF proposto = tempo efetivamente operando no período / falhas confirmadas iniciadas no período. Unir intervalos sobrepostos antes de somar. Informar população, tempo observado e quantidade de falhas. Zero falhas retorna null. Horímetro exige validação e segmentação por troca/reset.

MTTR proposto = média do tempo ativo de reparo por falha restabelecida no período. Unir intervalos de reparo por falha e excluir pausas registradas. Dois técnicos simultâneos não duplicam tempo decorrido. Horas-pessoa exigem indicador próprio. Usar reparo completo das falhas restabelecidas na janela e declarar essa regra de coorte.

Exemplo — 100 h de operação e duas falhas resultam em MTBF de 50 h. Reparos ativos de 2 h e 4 h resultam em MTTR de 3 h. Uma NC aberta por 20 h contribui ao IND07.

MTTBR permanece sem definição adotada. Confirmar significado usado pela empresa antes de criar fórmula.

## 11. API proposta

Prefixo /api/v1, UUIDs e códigos legíveis separados, paginação e ordenação estável. Limitar lotes, uploads e períodos. Erros possuem code, detail, fields, correlation_id e current_version quando autorizado.

| Área | Contratos |
|---|---|
| Acesso | GET /me, /me/permissoes, POST /dispositivos e /dispositivos/{id}/revogar. Login conforme OIDC. |
| Frota | GET/POST /equipamentos, GET/PATCH /equipamentos/{id}, POST /equipamentos/{id}/transferencias e /inativar. Catálogos próprios. |
| Checklist | Modelos, versões, grupos e itens em rascunho, POST /versoes-checklist/{id}/publicar e GET /formulario. |
| Agenda | GET/POST /programacoes, PATCH /programacoes/{id}, POST /programacoes/{id}/cancelar. |
| Ordem de serviço | GET/POST /serviceorders, GET /serviceorders/{id}, /revisoes, POST /cancelar e /retificacoes. |
| Revisão | GET /revisoes-ordem_servico/{id}, PUT /respostas, GET /pendencias, POST /selar e /confirmacoes. |
| Arquivo | POST /uploads, PUT /uploads/{id}/conteudo, POST /finalizar, POST /evidencias, GET /arquivos/{id}/download. |
| NC | Listar/detalhar e comandos atribuir, alterar-prazo, iniciar-tratamento, submeter, verificar, reabrir, cancelar e encaminhar. |
| Ação | POST /ciclos/{id}/acoes, PATCH /acoes/{id} enquanto editável. |
| Documento | POST /revisoes-ordem_servico/{id}/relatorios, GET /relatorios/{id} e /download. |
| Offline | GET /sync/bootstrap e /changes, POST /sync/operations, GET /sync/operations/{id}, POST /sync/conflitos/{id}/resolver. |
| Notificação | GET /notificacoes, POST /notificacoes/{id}/ler, PUT /dispositivos/{id}/push, GET/PUT /me/preferencias-notificacao. |
| Métricas | GET /indicadores/operacional, /manutencao, /agenda, /historico, /confiabilidade e /definicoes. |
| Confiabilidade | Registrar/consultar falhas e intervalos operacionais/reparo, com permissão e auditoria. |

Comandos reenviáveis recebem chave idempotente. Alterações concorrentes recebem versão-base. Usar 401 para autenticação, 403 proibição, 409 conflito, 422 regra semântica e 503 falha temporária. Formalizar caminhos completos em OpenAPI. Adaptar consumidores antigos explicitamente.

## 12. TDD e critérios de aceite

Escrever teste de comportamento que falha, implementar e refatorar. Usar Clock fixo e IDs previsíveis. Domínio testa sem Spring. Persistência testa migrations reais em PostgreSQL.

Executar o teste antes da alteração de produção e confirmar a falha esperada. Falha de ambiente ou compilação não demonstra a regra. Para bugs, registrar evidência antes/depois. Refatorações preservam testes de comportamento, com caracterização quando houver lacuna. Mudanças documentais passam por revisão de conteúdo e referências.

Testar contratos e invariantes observáveis. Evitar testes que apenas reproduzem getters, detalhes privados ou sequência interna de chamadas. Concorrência usa transações independentes e coordenação determinística. Surefire/Failsafe e testes arquiteturais devem participar do ciclo Maven verificado no CI.

| Área | Casos obrigatórios |
|---|---|
| Acesso | Duas frentes, IDs adivinhados, download, indicador, dispositivo alheio e revogação. |
| Checklist | Publicação concorrente, escrita direta em publicado e código duplicado entre grupos. |
| Execução | Lote inválido faz rollback, versão incompatível falha e duas escritas produzem conflito. |
| Documento | Evidência pendente bloqueia, hash diverge, retificação preserva PDF e NC. |
| NC | Selagem repetida, duas anomalias na mesma resposta, autoverificação e ciclo antigo rejeitados. |
| Offline | Reinício, perda de ACK, retry, chave repetida com outro corpo, dependências, token expirado e retirada de acesso. |
| Feed | Transação lenta, paginação concorrente, cursor expirado e bootstrap com backlog. |
| Kafka | Broker fora, queda após envio, duplicidade, ordem por agregado, DLQ/replay e provedor ambíguo. |
| Métricas | Zero, NA, cancelada, reaberta, retificação, anexos múltiplos, timezone e reservas no mesmo dia. |
| Modelo | Constraints/triggers, migração, intervalos sobrepostos e escrita direta inválida. |
| Arquitetura | Dependências para dentro, ausência de ciclos e uso apenas dos contratos públicos entre módulos. |

Contratos testam JSON, nulabilidade, paginação, erros e compatibilidade de protocolo. Cobertura é sinal complementar aos testes de invariantes e falhas reais.

## 13. Spec Kit e plano de entrega

Usar a versão instalada do Spec Kit e confirmar seus comandos. Criar constituição, especificação funcional, esclarecimentos, plano, tarefas, análise de consistência e implementação. Registrar versão do kit. Cada feature contém spec.md, plan.md, tasks.md, contratos, modelo e aceite. Vincular RB/A/IND aos testes e endpoints.

| Etapa | Entrega verificável |
|---|---|
| E01 | Bootstrap, módulos, segurança, migrations, observabilidade e teste arquitetural. |
| E02 | Frota e lotação com acesso por frente. |
| E03 | Checklist publicado e imutável. |
| E04 | Revisão e evidência com salvamento e concorrência. |
| E05 | Selagem, NC, confirmação e PDF rastreável. |
| E06 | Tratamento por ciclos e decisão de outro usuário. |
| E07 | Offline end-to-end com perda de ACK e reinício do APK. |
| E08 | Kafka, caixa de entrada, push e replay idempotente. |
| E09 | Agenda e métricas reconciliáveis. |
| E10 | Coleta validada para MTBF/MTTR com cobertura e amostra. |
| E11 | Importação, restauração, homologação e piloto. |

E07 pode começar pelos contratos de E04, e seu aceite completo depende de E05. E10 exige validação dos critérios de falha e coleta de intervalos.

### Relação com as features do AGENTS.md

| Feature | Etapas e regras |
|---|---|
| F01 Acesso e frota | E01/E02, RB01/RB02 |
| F02 Checklist publicado | E03, RB03 |
| F03 Ordem de serviço e fotos | E04, RB05/RB06, A01/A02 |
| F04 Confirmação e documento | E05, RB07/RB09, A03/A05 |
| F05 Correção verificada | E06, RB08/RB10, A04 |
| F06 APK offline | E07 e seção 8 |
| F07 Notificações Kafka | E08 e seção 9 |
| F08 Agenda e indicadores | E09, RB04 e IND01–IND15 |

Priorizar o fluxo operacional F01–F06 e suas dependências. F07 pertence ao escopo solicitado. F08 depende de fatos centrais confiáveis. E10 só entra após validar fontes de falha/operação/reparo. A base técnica E01 deve crescer conforme as fatias exigirem infraestrutura.

## 14. Operação e migração

Logs usam correlation_id, operation_id e event_id. Medir latência, erros, conflitos, pendências, idade da outbox, lag, DLQ e falhas de upload/PDF. Liveness verifica processo. Readiness verifica capacidade de atender. Banco indisponível impede readiness. Kafka fora pode manter escrita com outbox disponível, com alerta de backlog.

Retenção de idempotência e tombstones acompanha a janela offline. Backup inclui banco e objetos. Testar restauração e correspondência dos hashes.

Na importação, identificar banco físico e migrations. Separar IDs demonstrativos. Corrigir duplicatas/órfãos em staging e preservar IDs reais, horários e hashes. Conferir contagens e amostras documentais. Durante corte, um backend escreve cada agregado. Retorno após novas escritas exige compatibilidade e reconciliação para preservar operações aceitas.

Ao concluir uma etapa, apresentar requisitos atendidos, arquivos, comandos efetivamente executados, resultados, decisões assumidas e pendências concretas. Atualizar especificações e ADRs quando a solução mudar.

## 15. Repositórios consultados

As referências orientam princípios e técnicas. As regras FLAPA e decisões explícitas deste documento definem o produto. Verificar dependências e licenças antes de reutilizar código.

| Referência | Aplicação |
|---|---|
| Clean Code JavaScript | Nomes claros, responsabilidade de funções e redução de complexidade, adaptados ao Java. |
| Clean Architecture Example Java | Separar casos de uso, entradas e provedores de dados. |
| DDD by Examples Library | Modelar fronteiras, agregados e consistência segundo o domínio. |
| Test Double TDD | Ciclo teste que falha, implementação e refatoração. |
| JUnit Framework | Automatizar testes JVM. |
| GitHub Spec Kit | Especificação, planejamento e tarefas rastreáveis. |
| Java Design Patterns | Consulta pontual de padrões quando o problema justificar. |
| AGENTS.md e AGENTS.md do Spec Kit | Contexto executável para agentes, documentos arquiteturais aplicáveis e evidência de validação. |
| Spring Modulith e ArchUnit | Verificação de fronteiras, dependências e ausência de ciclos. |

[Clean Code](https://github.com/ryanmcdermott/clean-code-javascript) · [Clean Architecture Java](https://github.com/mattia-battiston/clean-architecture-example) · [DDD Library](https://github.com/ddd-by-examples/library) · [TDD](https://github.com/testdouble/contributing-tests/wiki/Test-Driven-Development) · [JUnit](https://github.com/junit-team/junit-framework) · [Spec Kit](https://github.com/github/spec-kit) · [Padrões Java](https://github.com/iluwatar/java-design-patterns)

[Formato AGENTS.md](https://github.com/agentsmd/agents.md) · [Instruções do Spec Kit](https://github.com/github/spec-kit/blob/main/AGENTS.md) · [Spring Modulith](https://github.com/spring-projects/spring-modulith) · [ArchUnit](https://github.com/TNG/ArchUnit)

## 16. Instrução inicial para execução

Leia o AGENTS.md da raiz, este documento e as instruções locais aplicáveis. Inspecione o novo repositório e suas convenções. Produza constituição e especificação E01, registrando banco, identidade, armazenamento e versões compatíveis. Crie ADRs das decisões propostas. Implemente E01 com teste arquitetural e smoke test executado. Avance pelas features F01–F08 e etapas correspondentes usando o ciclo teste que falha, implementação e refatoração. Prepare E10 com fontes de dados e critérios de falha que dependem da FLAPA. Para cada nova abstração, identifique responsabilidade e consumidor. Preserve a ligação entre regra, algoritmo, schema, contrato e teste em cada entrega.

## Convenção adotada neste repositório

Arquivos, classes, métodos e pacotes usam inglês. Documentação e mensagens de negócio usam português. ServiceOrder significa ordem de serviço. Consulte docs/architecture.md e docs/project-structure.md para o estado implementado. O modelo alvo está em docs/database/target-model.dbml.
