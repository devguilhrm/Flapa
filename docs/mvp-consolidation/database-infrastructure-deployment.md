# Saga-senai — especificação técnica de banco, infraestrutura e deploy

Consolidação técnica em 10/12/2026. Base: backend FLAPA, frontend Saga-senai e respostas do responsável. Complementa [adaptações](product-scope-adaptations.md) e [apresentação das regras](business-rules-presentation.md).

**Natureza do documento:** estado atual + arquitetura proposta para implementação. Não é migration aplicada, ambiente provisionado, teste novo ou comprovação de restauração. As tabelas/rotas futuras abaixo são propostas; nomes e limites devem ser fechados na especificação da fatia antes de gerar SQL.

## 1. Baseline verificável

| Item | Estado na codebase |
|---|---|
| Runtime | Java 25 e Spring Boot 4.2.0 declarados no pom |
| Persistência | JDBC/JdbcClient e PostgreSQL; sem entidades JPA |
| Schema aplicado | V1–V12, 36 tabelas, conforme DBML exportado |
| Negócio | Monólito modular, contratos Java entre módulos |
| Consistência | Transações locais; TransactionRunner/NESTED e savepoints no sync |
| Arquivos | PNG/JPEG e PDF em bytea, com SHA-256 |
| Autenticação | Resource Server JWT, emissor configurável externamente |
| Mensageria | Outbox, Kafka, inbox, retry e DLT |
| Radar | Totais mensais declarados, fórmula frontend-v1, amostras imutáveis |
| Verificação anterior | 80 testes, conforme validation.md; não valida o novo escopo |

Não há evidência nesta tarefa de OIDC real, infraestrutura de produção, PWA offline homologada, CI implantado ou restauração executada. O modelo alvo de 49 tabelas é uma proposta anterior e não deve ser aplicado como atalho para atender às respostas novas.

## 2. Limites arquiteturais preservados

Manter um backend e um banco lógico da empresa, com frentes como escopo organizacional. Não introduzir multiempresa/tenant sem requisito. Não duplicar o domínio num backend para gestor e outro para técnico.

Cada módulo conserva sua escrita. Execução coordena a inspeção; Tratamento possui NC/ciclo/resolução; Frota possui cadastro e situação operacional; Agenda possui reserva e pedido de cancelamento; Analytics lê fatos e emite apuração. SQL analítico cruzado é leitura documentada, não autorização para atualizar qualquer tabela.

Selagem/conclusão, materialização de NC, auditoria e outbox permanecem atômicas quando fizerem parte da mesma garantia. Se bloqueio por NC alta/crítica ocorrer na conclusão, o contrato de Frota e a ordem global de locks precisam participar do desenho antes da implementação.

## 3. Modelo de identidade e autorização a adaptar

### 3.1 Dois papéis de produto

Definir gestor e técnico no provedor/contrato central, com associação inequívoca ao usuário local. Papéis acumuláveis ainda são pendência; não inferir pelo nome, e-mail ou campo enviado pelo navegador.

Uma implementação proporcional pode ter `usuario.papel` quando houver um papel por pessoa, ou associação `usuario_papel` se o acúmulo for aceito. Não implementar as duas alternativas nem uma matriz genérica de permissões sem necessidade.

### 3.2 Três eixos de controle

```text
autenticação válida
  AND permissão para a intenção
  AND escopo autorizado do recurso
```

O JWT atual usa scopes; eles precisam ser mapeados às intenções novas. Os nomes definitivos não estão configurados neste documento. Não basta emitir `orders:read` e supor que isso significa “somente minhas inspeções”.

- Gestor: dados das frentes sob sua gestão, administração e endpoints analíticos.
- Técnico: próprias reservas, atribuições, execuções e arquivos relacionados; referências necessárias à execução/publicação.
- Publicação de checklist: permissão específica para técnico, sem liberar edição de Frota.
- Gráficos: recusa no servidor para técnico, inclusive acesso por URL direta.
- Descarga de arquivos: revalidar recurso/atribuição, não apenas a rota da lista.

### 3.3 Relações necessárias

Adicionar responsável operacional à inspeção ou uma atribuição com vigência/histórico. `criada_por_id` registra autoria da abertura e não substitui o técnico designado. Gestor pode criar para um técnico.

Guardar mudanças de responsável com ator e motivo. Consultas devem filtrar por frente e atribuição antes de paginação/agregação. Revalidar no upload, detalhe, confirmação, sync e PDF. Testar tecnicamente o caso de dois técnicos na mesma frente: hoje a autorização apenas por frente não atende ao novo isolamento individual.

Atribuições para inspeções avulsas abertas por técnico devem nascer com o próprio técnico como responsável, salvo fluxo de substituição autorizado. Definir quem atribui trabalhos originados por NC.

## 4. Evolução proposta do esquema

Não há contagem final de tabelas-alvo antes de aceitar os pontos pendentes. A lista distingue reutilização do existente de dados novos, sem impor uma classe por relação.

| Área | Evolução relacional candidata | Garantias exigidas |
|---|---|---|
| Usuário | Papel e atribuições operacionais | Técnico não consulta execução alheia; histórico preservado |
| Equipamento | Patrimônio, placa, série original, ano, código interno/QR | Normalização, placa não reutilizada e regras de unicidade aceitas |
| Equipamento | Evento de reativação e situação operacional | Versão-base, motivo e independência da decisão de liberação |
| Modelo físico | Política de medidores aplicáveis | Não impor km por nome genérico da categoria |
| Checklist | Rascunho central e autoria | Escrita versionada; publicação imutável |
| Item | Regras de justificativa NA e evidência por condição | Observação/foto alternativa ou obrigatória conforme regra |
| Inspeção | Atribuído, título/código, local, operador, observação, início/conclusão | Estados explícitos e timestamps com proveniência |
| Inspeção | Eventos de medição e substituição | Numeric, sequência cronológica e replay |
| Agenda | Histórico de reprogramação e pedido de cancelamento | Não cancelar antes da decisão; reserva identificada |
| NC | Origem de reinspeção/resolução | Vínculo forte com achado/equipamento e contagem única |
| Correção | Evidência de ciclo/intervenção | Alvo autorizado, imutabilidade após submissão |
| Frota | Decisões de liberação/bloqueio | Registro sucessivo com origem e justificativa |
| Arquivos | Retirada lógica/retificação e trilha | Não destruir documento selado por comando comum |
| Documento | Emissão e vínculo a decisão/versão de fonte | Bytes/hash preservados e retry único |
| Radar | Versões de amostra, fechamento e ajustes | Uma vigente por equipamento/mês/fórmula |
| Notificação | Evento semântico, prioridade e entrega por canal | Deduplicação por destinatário/tipo/origem |
| Auditoria | Eventos além da ordem atual | Consulta por recurso/ator/tempo com payload seguro |

### 4.1 Identificadores de equipamento

Usar UUID como identidade interna estável. Placa e patrimônio são identificadores de negócio; série física não deve receber prefixos inventados para satisfazer padrão de frente.

Antes de criar índice, normalizar valores legados e produzir relatório de colisões. Placa pode ter forma normalizada para comparação e valor de exibição; a política de caracteres deve corresponder aos veículos reais. Índice de placa não deve filtrar apenas equipamentos ativos, porque a regra recebida proíbe reutilização após baixa.

Para impedir reutilização após mudança cadastral de placa, apenas UNIQUE na placa corrente é insuficiente: preservar uma reserva/histórico de identificadores já associados. Correção de erro de digitação precisa de procedimento que não permita burlar a regra. Unicidade global de série e patrimônio ainda depende de aceite.

QR deve identificar cadastro por código público opaco, com autorização posterior; não armazenar JWT ou senha no código. Rotação do código deve preservar o equipamento e manter auditoria. A política final de QR está pendente.

### 4.2 Estados da inspeção

O enum atual da ordem contém OPEN/CANCELLED; a revisão DRAFT/SEALED não cobre sozinha todos os estados pedidos. Introduzir transições de produto ABERTA → EM_ANDAMENTO → CONCLUIDA com timestamps centrais e origem da operação.

Não duplicar estado livre entre ordem e revisão sem reconciliação. A proposta é a ordem controlar o ciclo operacional e a revisão controlar o conteúdo. Concluir exige conteúdo apto/selagem/confirmação conforme o contrato final, e atualiza o estado operacional na mesma garantia.

Rascunho central/local é conteúdo recuperável, não um status que contradiz “em andamento” depois de iniciado. Registrar também último recebimento central para evitar apresentar informação offline não recebida como tempo real.

Retificação conserva a identidade da ordem e cria revisão nova; não transforma a execução histórica em um trabalho diferente. Definir o estado visível durante retificação sem apagar a conclusão original.

### 4.3 Medições e tempo

Tabela candidata `medicao_equipamento` com: id, equipamento, inspeção/revisão, tipo de medidor, valor, unidade, evento informado, recebimento central, ator, dispositivo/operação quando aplicável, origem e referência à medição substituída.

- Horímetro: NUMERIC com duas casas, sem float para leitura exata.
- Hodômetro: inteiro não negativo na unidade km; não aceitar fração e truncá-la silenciosamente.
- Limite do tipo numérico é capacidade técnica, não teto de negócio arbitrário. Excesso retorna erro explícito.
- `occurredAt` informado e `receivedAt` central são distintos.
- Fuso de apresentação e calendário de negócio: `America/Recife`; persistência de instantes: timestamptz, comunicação ISO-8601/UTC.
- Ordenação de leituras deve ser determinística: instante do evento + critério de sequência/recebimento/ID definido. Não confiar na ordem de chegada de requisições.

Ao inserir leitura atrasada, bloquear o equipamento/medidor e conferir predecessor e sucessor válidos. Ler somente o máximo atual pode rejeitar um dado histórico legítimo ou aceitar regressão na sequência. Leituras iguais são permitidas; retry da mesma operação recupera a mesma linha. Correção cria versão/substituição, não UPDATE no conteúdo confirmado.

“Sem editar data/hora” aplica-se ao usuário. O dispositivo ainda pode ter relógio incorreto. Preservar proveniência e classificar divergências, sem inventar um intervalo máximo de tolerância como se fosse política aceita. Limites de retroatividade e troca/reset ainda precisam de especificação.

### 4.4 Agenda e sobreposição

O trigger atual bloqueia sobreposição do mesmo equipamento. A proposta nova exige também inspetor. Para duas reservas concorrentes em equipamentos diferentes e mesmo técnico, lock apenas da máquina é insuficiente.

Definir coordenação determinística por recurso de inspetor e equipamento, ou constraints de exclusão adequadas com testes no PostgreSQL e avaliação da extensão necessária. Não incluir uma dependência apenas por preferência. Reservas não canceladas ocupam intervalo semiaberto `[início,fim)`; duração deve ser positiva.

Pedido de cancelamento: id, reserva, solicitante, motivo, estado PENDENTE/ACEITO/RECUSADO, decisor, justificativa e horários. Proteger uma decisão terminal e reenvio. Aceite cancela a reserva e grava outbox na mesma transação; recusa não altera a reserva.

Reprogramação usa versão-base e evento com intervalo anterior/novo. Atender deve apontar a inspeção por ID e exigir documento emitido segundo G05; não deduzir atendimento apenas pelo dia da execução.

### 4.5 NC, resolução e liberação

Reutilizar NC/ciclo/ação/decisão existentes. Acrescentar vínculo explícito da reinspeção à ocorrência; comparar equipamento, achado e classificação/identidade de item entre versões, sem depender de texto livre.

Item UUID muda em publicação nova: para verificar o mesmo critério em outra versão, definir identidade estável da pergunta ou mapeamento aprovado de equivalência. Não encerrar automaticamente pela coincidência de código textual sem política definida.

Registrar resolução por fonte MANUAL_GESTOR ou REINSPECAO e referência da evidência/decisão que a sustenta. Deduplicar a resolução do mesmo problema e ciclo; reabertura cria evento novo e preserva a anterior. Identidade/contagem de nova recorrência precisam de vínculo próprio.

Decisão de liberação candidata: id, equipamento, inspeção/revisão de fundamento, resultado, motivo, gestor, instante e decisão anterior/substituída. Impedimento por NC alta/crítica deve ter fonte consultável. Não transformar qualquer um dos quatro eixos de situação em booleano universal.

Antes de liberar, bloquear equipamento e verificar NCs impeditivas vigentes no mesmo limite transacional. Conclusão que cria NC alta/crítica e liberação concorrente precisam de protocolo comum. A ordem global de locks deve ser revista para evitar equipamento → revisão em um fluxo e revisão → equipamento em outro.

Definir se o bloqueio é projeção derivada das NCs/decisões ou estado persistido reconciliável; não manter dois estados independentes que possam discordar. Fechar a NC não cria automaticamente decisão de liberação.

### 4.6 Evidências e PDF

`evidencia_resposta` atual é imutável. O novo requisito de remoção não deve levar a desabilitar globalmente esse trigger. Definir estados/vínculos de anexos do rascunho e trilha de remoção; conteúdo que participou de manifesto/PDF conserva bytes e hash.

Evidência de correção tem alvo de ciclo/ação, não resposta de inspeção. Pode haver armazenamento de bytes compartilhado, mas o vínculo deve garantir exatamente um alvo autorizado. Evitar tabela genérica com tipo/ID sem integridade referencial verificável.

Para PNG/JPEG, manter decodificação, limites e hash no servidor; validar conteúdo e não só MIME/ extensão. Reter original e metadados mínimos necessários. Compressão/redimensionamento, se adotados, precisam distinguir hash de original e derivado.

Emissão documental: fonte imutável, template versionado e identidade de emissão. O PDF atual tem unicidade revisão/template; incluir decisão de liberação posterior requer documento complementar ou nova identidade de fonte, nunca alteração dos bytes anteriores.

Se o técnico conclui e a renderização falha, registrar conclusão e pendência de emissão recuperável conforme desenho aceito. A reserva não deve ser marcada atendida enquanto o requisito PDF não estiver satisfeito. Não manter uma transação de negócio aberta indefinidamente aguardando trabalho pesado; considerar job durável pelo padrão já instalado quando necessário.

### 4.7 Radar: fonte e retificação

Preservar a versão aceita de fórmula: operação/falhas resolvidas, reparo/falhas resolvidas, disponibilidade percentual e R(t) exponencial. O novo reconhecimento de falha resolvida não autoriza inventar horas de reparo a partir do tempo total da NC.

Separar fonte declarada de apurada por eventos. Para uma população, não somar amostra declarada e contagem automática dos mesmos problemas. Registrar identificadores dos fatos incluídos, versão da apuração e instante de corte.

Proposta de retificação: raiz da amostra identifica equipamento/mês/fórmula; versões preservam valores, fonte, causas, autor, motivo e versão substituída. Índice/constraint garante uma vigente, com troca serializada. Não retirar imutabilidade das V12 para permitir UPDATE livre.

Fechamento mensal deve conservar o boletim emitido. Fato recebido depois pode gerar ajuste, não modificar silenciosamente o passado. A data de evento usada no mês e o critério para reabertura/resolução posterior precisam ser documentados no contrato da apuração.

Horas de múltiplos executores não são somadas como tempo decorrido do mesmo equipamento. Caso evolua para intervalos, unir sobreposições por equipamento e categoria temporal antes de calcular; não somar operação e reparo simultâneos como se fossem independentes sem explicitar a regra. Por enquanto, a integridade factual das horas declaradas depende da conferência humana.

### 4.8 Auditoria e retenção

A tabela auditoria atual referencia ordem e não representa automaticamente “todos os fatos”. Expandir cobertura por eventos de cada proprietário ou uma trilha técnica com identidade de recurso e payload controlado. Um UUID polimórfico genérico não fornece sozinho a integridade de uma FK de negócio.

Auditar autoria, intenção, versão, transição, motivo, horários e origem; não copiar tokens/senhas para log/payload. Download administrativo e exportação precisam de registro proporcional.

Retenção indeterminada impede limpar fatos apenas para economizar espaço. Dimensionar crescimento de bytea, índices e backups; arquivamento futuro deve conservar hashes, vínculos e possibilidade de recuperação. Tombstones e recibos de sync têm política própria vinculada à janela offline ainda pendente; apagar recibo cedo pode permitir duplicação.

## 5. Estratégia de migrations e compatibilidade

1. Congelar versão do contrato e inventário real, incluindo linhas que só existem como exemplos no frontend.
2. Criar migrations **novas após V12**, numeradas somente quando implementadas. Este documento não reserva V13 para uma mudança específica.
3. Preferir expansão compatível: colunas inicialmente opcionais quando legado não possui o fato; não fabricar placa, hora, liberação ou autor.
4. Gerar relatório de dados incompletos/duplicados e obter tratamento aceito.
5. Fazer backfill apenas com origem conhecida, preservando rastreabilidade.
6. Validar e tornar obrigatórias as constraints conforme a janela de implantação.
7. Atualizar contratos e clientes; retirar campos antigos somente com migração explícita.
8. Exportar DBML do PostgreSQL e regenerar Mermaid. Documentar checks/índices/triggers que o exportador não representa.

Para o legado OPEN, não deduzir automaticamente EM_ANDAMENTO só porque existe rascunho. Classificar com fatos disponíveis e sinalizar incerteza. Para SEALED, a conclusão técnica e a confirmação podem fornecer fatos distintos; não inventar horário de início.

Para usuário sem papel conhecido, não conceder gestor a todos por default de migration. Provisionamento deve ser controlado e validado antes de habilitar uso.

## 6. Contratos HTTP e protocolo offline

Continuar com `/api/v1`, UUIDs e erro `code/detail/fieldErrors`. Qualquer mudança de nome/tipo/cardinalidade precisa de mapeamento frontend e teste de compatibilidade.

Intenções futuras candidatas: iniciar/concluir inspeção; registrar/corrigir medição; solicitar/decidir cancelamento; reprogramar; registrar liberação; submeter/verificar resolução; retirar anexo do rascunho; retificar amostra. Não apresentar esses nomes como endpoints já registrados.

Cada comando define ator autenticado, chave idempotente, versão-base, estado permitido, acesso, efeitos na mesma transação, resposta e erro. Operações offline novas chamam os mesmos casos de uso online, sem duplicar regra no adaptador de sync.

### Matriz obrigatória por campo

```text
campo da tela -> significado -> DTO/rota -> origem SQL ou fórmula
             -> permissão/escopo -> regra de alteração -> teste
```

Datas, rótulos de situação e gráficos não precisam de coluna idêntica ao nome TypeScript. `progresso` é calculado; frente corrente deriva da lotação; estado visual de modal/etapa é local. Código de exemplo não deve ser promovido a UUID de produção.

## 7. Web offline: persistência local e recuperação

Proposta: mesma web para gestor/técnico, com PWA para o técnico. Cache de assets pode permitir abrir a interface sem rede, mas não substitui banco local para respostas/arquivos/operações.

Usar IndexedDB para dados estruturados e blobs, com transação local que registre edição e operação de envio de forma consistente. A API suporta persistência de dados estruturados e arquivos; isso não torna qualquer navegador uma garantia de retenção eterna. [IndexedDB — MDN](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API).

Solicitar armazenamento persistente quando disponível e tratar recusa, quota e limpeza pelo usuário. O navegador pode não conceder a solicitação; não prometer que dados locais nunca serão removidos. [StorageManager.persist — MDN](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist).

Fila proposta: PENDING → SENDING → ACKNOWLEDGED, com CONFLICT/REJECTED preservados. Payload fica imutável após início do envio. ACK só limpa a operação local depois de o resultado central estar duravelmente salvo no dispositivo.

Arquivos têm fila/dependência própria; foto obrigatória pendente impede conclusão válida. Reenvio usa UUID/bytes estáveis. Não depender exclusivamente de background sync: oferecer sincronização ao abrir a aplicação e ação manual, com progresso/erro visíveis.

Segregar dados locais por usuário e empresa/frente/atribuição; logout não pode simplesmente misturar a fila de um técnico com a sessão seguinte. Política para fila não enviada no logout e duração offline ainda precisam de aceite. Revogação remota não apaga um dispositivo desconectado.

Casos obrigatórios: fechar navegador/processo, reiniciar aparelho, perder conexão em foto, perder ACK, conflito de versão, espaço insuficiente, relógio incorreto, usuário revogado e atualização da PWA com fila antiga. Atualização de schema local também precisa de migração; não apagar IndexedDB como mecanismo de upgrade.

## 8. Topologia proposta de infraestrutura

```mermaid
flowchart LR
  G[Gestor web] --> TLS[HTTPS / proxy]
  T[Técnico web PWA] --> TLS
  TLS --> SPA[Frontend estático]
  TLS --> API[Backend Java 25]
  G --> IDP[Provedor de identidade]
  T --> IDP
  API --> IDP
  API --> PG[(PostgreSQL privado)]
  API --> K[Kafka privado]
  PG --> BK[Backup protegido fora da instância]
```

Mesmo domínio com proxy para `/api` reduz complexidade de CORS. Se usar domínios distintos, allowlist explícita, preflight e exposição dos headers de paginação; nunca usar CORS como autorização. A configuração CORS ainda precisa ser implementada no baseline.

PostgreSQL e Kafka não devem ser publicados diretamente ao navegador/internet. Dimensionamento e escolha de hospedagem dependem de volume, orçamento e RTO/RPO ainda não definidos. Não é necessário introduzir Kubernetes para provar organização arquitetural.

## 9. Identidade e segredos

Manter login individual via provedor OIDC confiável. SPA é cliente público: não colocar client secret em bundle React. Selecionar fluxo apropriado para cliente público ou arquitetura BFF explicitamente, sem misturar contratos de cookie e Bearer por acidente.

Configurar issuer, validação de audience, TLS e mapeamento dos papéis/scopes. Só testar com `jwt()` não valida assinatura real ou configuração do provedor.

Segredos do banco, administração do provedor e credenciais de backup pertencem ao ambiente/secret store; não ao Git nem ao `.env.example`. Um gestor da aplicação não precisa receber senha de superusuário do PostgreSQL para ser responsável pelo processo de restauração.

Roles de banco propostas: proprietário/migrador de schema separado do runtime; runtime com privilégios mínimos das operações implementadas; operador de backup/restauração controlado. Revisar permissões de tabelas, sequências e funções. Separar roles não substitui testes de autorização na aplicação.

Não fornecer DELETE global ao runtime para implementar a remoção visual de foto. Rotinas de eliminação física por DBA têm procedimento e registro próprios, ainda pendentes de política.

## 10. Configuração de ambiente

### Já consumida no baseline

| Variável | Finalidade |
|---|---|
| BANCO_URL | JDBC do PostgreSQL |
| BANCO_USUARIO / BANCO_SENHA | Identidade do banco |
| SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI | Emissor confiável |
| KAFKA_SERVIDORES | Brokers |
| NOTIFICATIONS_ENABLED | Relay/listener de notificação |
| API_DOCS_ENABLED | Swagger/OpenAPI |

### Configuração que ainda precisa ser desenhada/implementada

Origem pública, audience esperada, cliente OIDC web, papéis, CORS se necessário, fuso de apresentação America/Recife, emissor visual do PDF/logotipo, storage local da PWA, worker de emissão se adotado, readiness, observabilidade, backup e alertas. Não inventar nomes de variáveis como se já existissem no application.properties.

O perfil `base` não disponibiliza funções de negócio nem comprova prontidão do banco/broker. Usar somente como diagnóstico mínimo de processo.

## 11. Pipeline e sequência de deploy

### Pipeline proposto

```text
checkout revisado
  -> JDK 25
  -> Maven Wrapper verify (unidade + arquitetura + PostgreSQL + Kafka)
  -> frontend typecheck/test/build
  -> contrato OpenAPI e testes de mapeamento
  -> artefatos versionados com commit/hash
  -> homologação
  -> aprovação da entrega operacional
  -> implantação monitorada
```

Testes de integrações usam binários temporários; validar o runner e suas dependências, sem apontar a suíte ao banco de produção. Fixar versões de ferramentas/containers quando o ambiente for definido, não usar tags móveis como garantia de reprodução.

### Implantação

1. Registrar artefato/commit, alterações de contrato e migrations esperadas.
2. Conferir espaço, conectividade privada e backup com restauração já ensaiada.
3. Aplicar Flyway com identidade apropriada; conferir checksums e dados migrados.
4. Subir backend com JDK correto e configuração real; verificar readiness, não apenas processo.
5. Publicar frontend compatível e conferir atualização da PWA sem perda da fila.
6. Executar smoke tests com gestor/técnico reais de homologação.
7. Habilitar tráfego conforme plano; observar erros, outbox e geração documental.

Rollback da aplicação só é seguro se o schema continuar compatível. Não executar migration reversa destrutiva para “voltar rápido”. Restaurar backup pode perder fatos aceitos depois do ponto recuperado; exige decisão operacional, comunicação e reconciliação.

## 12. Kafka e entrega de notificações

Preservar tópicos `flapa.notifications.v1` e `flapa.notifications.v1-dlt` e compatibilidade de envelopes. A decisão de incluir novos fatos semânticos exige versão e consumidores que os compreendam.

Conclusão normal e conclusão com NC devem ser distinguíveis sem gerar várias mensagens especiais para a mesma inspeção por replay. Chave de deduplicação deve incluir fato/versão/destinatário/canal, conforme o contrato da entrega. Resumo pode trazer contagem e maior criticidade.

Outbox acompanha commit do fato; inbox confirma efeitos antes do offset. Retry pode repetir mensagens. DLT precisa de processo de inspeção/replay que conserva identidade; não truncar inbox para forçar reprocessamento.

Canal interno pode funcionar inicialmente. Push web requer subscrição, permissão do navegador, provedor/configuração e estados de entrega próprios. A existência da notificação não equivale a push recebido ou lido.

Observar: volume/idade da outbox, tentativas, falhas de consumo, DLT, notificações não entregues e pendências de geração de PDF. Não transformar indisponibilidade de push em rollback da inspeção concluída.

## 13. Backup, restauração e retenção

A documentação oficial distingue dump lógico, cópia física e arquivamento contínuo/PITR. A escolha depende de tamanho e objetivos de recuperação, que ainda não foram aceitos. [PostgreSQL — Backup and Restore](https://www.postgresql.org/docs/current/backup.html).

Com bytea, o backup do PostgreSQL inclui fotos e PDFs. Caso haja object storage no futuro, backup e restauração precisam coordenar objetos, metadados e hashes; salvar apenas o SQL não bastará.

### Exemplo de ensaio, não executado nesta tarefa

Pressupõe serviços de conexão PostgreSQL já configurados sem expor senha na linha de comando, ferramentas compatíveis e **destino vazio e isolado** previamente criado pelo operador.

```powershell
pg_dump --dbname="service=flapa_prod" --format=custom --file="flapa-backup.dump"
pg_restore --dbname="service=flapa_restore_audit" --exit-on-error --no-owner "flapa-backup.dump"
```

Os nomes de serviço são exemplos, não existem por causa deste documento. Não usar o destino de produção nem opções de limpeza destrutiva para o ensaio. Proteger o arquivo, que contém dados e evidências.

Depois de restaurar: conferir migrations, contagens, referências, lotações, amostras/causas, bytes/hashes de fotos/PDF, usuários/permissões e fluxo funcional. Medir duração e ponto recuperado. Não habilitar o relay restaurado com credenciais produtivas durante teste, pois eventos pendentes podem ser reenviados.

Guardar cópias fora da instância original, controlar acesso, cifrar conforme ambiente e testar perda do host inteiro. Retenção indeterminada de negócio e retenção de backups são políticas distintas; o período de cada uma precisa ser aprovado.

“Sem indisponibilidade” não é um RTO/RPO definido. Sem valores, arquitetura de redundância e ensaios, não é possível declarar garantia zero de perda/parada. Gestor/administrador é responsável pelo procedimento; DBA opera com credenciais técnicas apropriadas.

## 14. Observabilidade e suporte

Correlacionar requisição, operação offline, ordem/revisão, NC, emissão e evento. Evitar conteúdo sensível em logs. Registrar erros de validação de modo agregável sem copiar imagens ou tokens.

Separar liveness e readiness. Banco indisponível deve afetar prontidão do negócio; Kafka indisponível pode ser degradação com outbox preservada, conforme capacidade do backlog e política aceita. Não reiniciar indiscriminadamente uma aplicação que está apenas acumulando eventos durante indisponibilidade do broker.

Alertas candidatos: espaço/latência do banco, erros de autenticação, falhas de transação, outbox antiga, DLT, PDF pendente, backup vencido e falha de restauração de teste. Limiares só são definidos após carga/objetivos conhecidos.

Não há dimensionamento aceito. Medir usuários simultâneos, inspeções/dia, fotos/inspeção, tamanho médio, retenção, janela offline e custo da renderização antes de escolher capacidade.

## 15. Verificação técnica das novas regras

| Grupo | Cenário obrigatório |
|---|---|
| Acesso | Técnico A não consulta inspeção/foto/PDF do técnico B na mesma frente |
| Publicação | Técnico publica checklist sem receber permissão de editar equipamento |
| Cadastro | Reativação preserva histórico e não libera a máquina automaticamente |
| Medição | Leitura regressiva recusada/corrigida; evento atrasado compara vizinhos; retry não duplica |
| Agenda | Reservas simultâneas para o mesmo inspetor em máquinas distintas têm um vencedor |
| Cancelamento | Técnico solicita; reserva só cancela após decisão autorizada e idempotente |
| Conclusão | Fechar navegador recupera rascunho; início/conclusão mantêm autoria e tempo |
| NC/liberação | Alta/crítica e liberação concorrentes não permitem estado incoerente |
| Resolução | Reinspeção de outro achado/equipamento não encerra a NC |
| Arquivo | Remoção de rascunho não destrói bytes de documento selado |
| PDF | Falha de emissão preserva conclusão e permite retry único; versão anterior permanece |
| Radar | Declaração e evento da mesma população não duplicam falhas; ajuste de mês fica rastreável |
| Offline | Processo encerrado e ACK perdido não perdem conteúdo nem repetem comando |
| Notificação | Conclusão com NC produz aviso especial único por destinatário autorizado |
| Operação | Restauração em destino isolado recupera dados/arquivos e mede recuperação |

Domínio usa Java puro; SQL temporal/locks/triggers usam PostgreSQL real; browser offline precisa de navegador/dispositivo real além de mocks. Contagem anterior de testes não substitui esses cenários futuros.

## 16. Portões para considerar deploy pronto

1. Aceites pendentes resolvidos e registrados nas especificações.
2. Matriz frontend–HTTP–SQL/fórmula completa para funções do MVP.
3. Migrations e upgrade com legado representativo passam.
4. Dois papéis e isolamento individual testados com emissor real.
5. Fluxo inspeção/NC/liberação/PDF/radar integrado no navegador.
6. Offline ensaiado com fechamento de processo, fotos e conflito.
7. Replay de notificações e recuperação de emissão comprovados.
8. Backup/restauração executados e objetivos aceitos.
9. Artefato, configuração e checklist de homologação registrados por gestor/técnico.

Até esses portões serem demonstrados, o sistema tem um plano técnico de evolução, não uma declaração de prontidão de produção.

## 17. Referências locais

- [pom.xml](../../pom.xml), [configuração atual](../../src/main/resources/application.properties), [.env.example](../../.env.example).
- [Modelo aplicado](../database/applied-model.dbml), [guia do banco](../database-guide.md), [migrations](../../src/main/resources/db/migration).
- [Contratos HTTP](../api-guide.md), [offline](../offline-guide.md), [operação](../operations.md), [validação anterior](../validation.md).
- [ADR 003](../adr/003-radar-frontend-formulas.md) e [questionário](../business-rules-questionnaire.md).

As referências externas foram consultadas para orientar as propostas, não para certificar que o ambiente local ou as máquinas de produção atendem a todas essas capacidades.
