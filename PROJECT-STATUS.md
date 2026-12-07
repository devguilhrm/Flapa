# Estado do projeto: o que já tem e o que falta

Atualizado em **7 de dezembro de 2026**, com base no código e na documentação presentes em `br`.

## Visão geral

O projeto já possui um backend executável para o fluxo principal de ordens de serviço: cadastro da base, checklist publicado, execução com respostas e fotos, selagem, confirmação, PDF, retificação e tratamento de não conformidades. Também existem agenda, indicadores centrais, recebimento de comandos offline e notificações via Kafka.

O escopo completo do superprompt ainda não está concluído. O aplicativo Android, a entrega push e a coleta necessária para MTBF/MTTR permanecem pendentes. Recursos descritos no modelo alvo não devem ser considerados implementados apenas por aparecerem no diagrama.

## O que já está implementado

### Estrutura e arquitetura

- Java 25, Spring Boot 4.2.0 e Maven Wrapper.
- Monólito modular organizado por capacidade de negócio.
- Separação entre domínio, casos de uso, contratos públicos e adaptadores HTTP, JDBC, Kafka e PDF.
- PostgreSQL com JDBC e migrations Flyway.
- Transações locais, controle de versão e savepoints para comandos de sincronização.
- Testes arquiteturais para independência do domínio/aplicação, ausência de ciclos e uso de contratos públicos entre módulos.
- Arquivos, classes e pacotes em inglês; documentação e nomes relacionais legíveis em português.
- `AGENTS.md` com orientações de TDD, DDD, Clean Architecture e critérios contra código desnecessário.

### Funcionalidades disponíveis

| Área | O que existe hoje |
|---|---|
| Acesso | Autenticação Bearer JWT pelo Resource Server, escopos, usuário local ativo e autorização por frente de trabalho |
| Cadastros | Usuários, frentes, associação usuário/frente, fabricantes, categorias, modelos, equipamentos com lotação inicial, componentes e tipos de defeito |
| Consulta da base | Frentes do usuário, equipamentos, responsáveis ativos, classificações e checklists compatíveis |
| Checklist | Publicação transacional de versão com grupos e itens, regras de obrigatoriedade/NA/observação/evidência e proteção do conteúdo publicado |
| Ordem de serviço | Abertura, consulta, listagem por frente, cancelamento com motivo, versão, auditoria e evento de saída |
| Revisão | Criação de rascunho, respostas em lote, consulta do conteúdo, detecção de versão desatualizada e pendências |
| Evidência | Upload de PNG/JPEG verificado, até 10 MB e 25 megapixels, SHA-256, vínculo ao item e download autorizado |
| Selagem | Validação das pendências, classificação das respostas NC, criação de não conformidades e preservação do manifesto |
| Confirmação | Registro de concordância do usuário com o hash e intenção explícita |
| Documento | Geração e download de PDF de revisão confirmada, com bytes/hash preservados e unicidade por revisão/template |
| Retificação | Nova revisão com origem e motivo, cópia de respostas/evidências e reaproveitamento validado da NC existente |
| Tratamento de NC | Atribuição de responsável/prazo, submissão de intervenção, ciclos, reprovação e aprovação por outro usuário |
| Histórico | Consulta de revisões, auditoria da ordem e não conformidades originadas |
| Agenda | Reserva com ID próprio, responsável e intervalo, bloqueio de sobreposição, cancelamento e atendimento vinculado à ordem por ID |
| Sincronização | Registro de dispositivo proprietário, hash do comando, dependência, recibo durável, rejeição/conflito e recuperação após perda de ACK |
| Notificações | Outbox transacional, publicação Kafka, inbox idempotente, retry, DLT, consulta privada e marcação de leitura |
| Indicadores | Cálculo no backend de conclusão, conformidade, NCs, criticidade, atrasos, tempo até conclusão, coortes, ranking, agenda, recorrência, produtividade e panorama |

### Algoritmos que já estão no backend

- **Salvar lote:** valida itens e versão antes de confirmar o conjunto; erro desfaz a operação.
- **Calcular pendências:** verifica resposta obrigatória, NA permitido, observação e evidência para NC.
- **Materializar NC:** usa UUID da classificação e preserva vínculos em retificações, evitando duplicação da NC referenciada.
- **Controlar tratamento:** exige ciclo corrente, responsável autorizado, versão atual e verificador diferente do executor.
- **Preservar documentos:** manifesto determinístico em UTF-8, SHA-256 e PDF persistido.
- **Deduplicar sincronização:** mesma chave/corpo recupera o recibo; mesma chave com outro corpo gera conflito.
- **Deduplicar notificações:** inbox e unicidades impedem duplicação por replay do evento.
- **Calcular indicadores:** consulta fatos centrais, evita multiplicação por fotos/revisões e retorna `null` para razões sem denominador.

O protocolo de sincronização aceita `OPEN_ORDER`, `CANCEL_ORDER`, `CREATE_REVISION`, `SAVE_ANSWERS`, `RECTIFY_REVISION`, `SEAL_REVISION` e `CONFIRM_REVISION`. Os arquivos usam upload separado e idempotente.

### Swagger/OpenAPI

- Interface em `/swagger-ui.html` e especificação JSON/YAML gerada.
- Esquema Bearer JWT, resumos por operação e escopos documentados.
- Controle de ativação por `API_DOCS_ENABLED`; ver [guia](docs/swagger-guide.md).

### Banco e documentação

- **9 migrations**, de V1 a V9.
- **33 tabelas no modelo aplicado**, exportadas do PostgreSQL após Flyway.
- **49 tabelas no modelo alvo expandido**, que inclui capacidades futuras.
- Constraints, índices e triggers para integridade, imutabilidade, vínculos e intervalos.
- Guia de 3FN, dependências funcionais e redundâncias históricas deliberadas. O banco inteiro não é declarado estritamente em 3FN: manifesto, PDF, hashes, estado corrente e envelopes de eventos possuem redundância controlada.
- DBML e Mermaid do modelo aplicado e do alvo, diagramas de arquitetura/fluxo e guias de API, algoritmos, offline e operação.

## O que falta implementar

### Funcionalidades de produto

| Área | Pendência concreta |
|---|---|
| Aplicativo Android | Criar projeto Java ou Kotlin, telas, autenticação, Room, arquivos privados, fila durável e envio com WorkManager |
| Integração com frontend | Conectar e validar as telas contra os contratos desta API; esta entrega em `br` não comprova a integração ponta a ponta do frontend legado |
| Offline completo | Feed incremental com cursor, tombstones, política de retenção/janela offline, resolução assistida de conflitos e upload resumível |
| Dispositivos | Endpoint administrativo de revogação; o banco já possui o registro e o recebimento rejeita dispositivo revogado |
| Frota | Comandos públicos de transferência de lotação e desativação de equipamento |
| Checklist | Evolução de versões dentro de um mesmo modelo pelo contrato público; atualmente a publicação cria um novo modelo com sua primeira versão |
| Execução | Medições de horímetro e rascunho de classificação persistido no servidor |
| Tratamento | Fotos de correção, comandos de reabertura/cancelamento de NC e ampliação para múltiplas ações por ciclo, se exigida pelo negócio |
| Notificações | Integração com provedor de push, acompanhamento de entrega, replay operacional de DLT e painel de backlog |
| Análises | Detalhamento analítico especializado e reconstrução de estados em instantes históricos arbitrários |
| Contrato da API | Tipar projeções genéricas e uniformizar nomes relacionais expostos; Swagger/OpenAPI v1 já integrado com esquemas derivados dos controllers |

### MTBF e MTTR

**Ainda não estão implementados como cálculos operacionais.** A API retorna indisponibilidade explícita e valores `null`.

Para implementá-los com dados confiáveis, falta definir falha operacional e registrar falhas confirmadas, início/restabelecimento, intervalos de operação, reparo ativo e pausas. Também faltam validação de cobertura, tratamento de sobreposições e resets de horímetro, migrations, casos de uso e testes dessa coleta.

- MTBF alvo: tempo efetivamente operando dividido pelas falhas confirmadas da população definida.
- MTTR alvo: média do tempo ativo de reparo das falhas restabelecidas, sem duplicar intervalos simultâneos.
- Tempo até conclusão de NC: já calculado, mas inclui espera e verificação; não equivale automaticamente a MTTR.

### Evoluções opcionais

Assinatura com certificado digital, armazenamento externo de objetos e editor avançado de checklist não fazem parte da implementação atual. Sua adoção depende de necessidade de produto. Hoje, fotos e PDFs ficam no PostgreSQL; a confirmação registra concordância e hash, sem certificado digital.

## O que precisa de configuração externa

Estes itens são necessários para operar o sistema no ambiente de destino:

- PostgreSQL dedicado, credenciais e aplicação das migrations.
- Emissor OIDC, usuários, tokens, escopos e validação dos parâmetros reais da API.
- Kafka e tópicos de eventos/DLT; ativação do processamento de notificações.
- Provisionamento dos usuários locais, suas frentes e cadastros iniciais.
- TLS, segredos, backup/restauração, monitoramento e processo de implantação.
- Pipeline automatizado de build/testes e infraestrutura de homologação.

O perfil `base` serve somente à inicialização/health. Para usar as funções de negócio, é necessário executar a configuração completa. O health atual informa disponibilidade do processo, não prontidão do banco e do broker.

## O que já foi validado e o que ainda precisa de validação

A última execução documentada, em **7 de dezembro de 2026**, foi `mvnw.cmd -q clean verify` com Java 25: **30 testes, sem falhas, erros ou testes ignorados**, incluindo PostgreSQL real temporário, Kafka embarcado e a integração Swagger/OpenAPI. Consulte [validação](docs/validation.md) para os cenários e limites da evidência.

Os testes abrangem arquitetura, cancelamento, pendências, manifesto, health e fluxos HTTP de persistência, isolamento, evidência, retificação, PDF, agenda, tratamento, sync, Kafka, indicadores e cancelamentos concorrentes.

Ainda precisam de validação específica: APK real com reinício/perda de conexão, emissor OIDC real, push, importação do legado, carga de produção, queda de broker durante publicação, recuperação/replay de DLT e restauração de backup.

## Ordem sugerida para continuar

1. Preparar homologação com PostgreSQL, OIDC e Kafka e validar o fluxo operacional completo pela API.
2. Integrar o frontend e fechar eventuais diferenças de contrato encontradas no uso real.
3. Criar o APK e testar persistência local, fotos, conflitos, reinício e perda de ACK.
4. Completar os comandos de frota/tratamento exigidos pelo MVP e a administração de dispositivos.
5. Integrar push e consolidar monitoramento, recuperação de falhas e pipeline.
6. Implementar a coleta de confiabilidade antes de ativar MTBF/MTTR.

## Onde consultar os detalhes

- [Entrada e execução](README.md)
- [Features e limites](docs/features.md)
- [Contrato HTTP](docs/api-guide.md)
- [Algoritmos e fórmulas](docs/algorithms.md)
- [Arquitetura](docs/architecture.md)
- [Banco e 3FN](docs/database-guide.md)
- [Modelo aplicado](docs/database/applied-model.dbml) e [modelo alvo](docs/database/target-model.dbml)
- [APK e offline](docs/offline-guide.md)
- [Operação](docs/operations.md)
- [Validação observada](docs/validation.md)
- [Inventário de arquivos e pastas](docs/project-structure.md)
