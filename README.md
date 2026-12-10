# Flapa

Backend FLAPA em **Java 25 / Spring Boot 4.2.0**, com PostgreSQL, Flyway, Kafka e organização em monólito modular. Arquivos, classes e pacotes usam inglês; documentação, mensagens e nomes relacionais legíveis usam português. `ServiceOrder` significa ordem de serviço.

O fluxo implementado permite cadastrar a base, publicar checklist, abrir ordem, responder revisão, anexar imagem, selar, confirmar, emitir PDF e retificar preservando o histórico. Não conformidades seguem atribuição, intervenção e verificação independente. Operações offline recebem confirmação durável; notificações percorrem outbox, Kafka e inbox. Agenda e indicadores consultam os fatos centrais.

## Começar

```powershell
$env:JAVA_HOME="$env:USERPROFILE/.jdks/ms-25.0.4.1"
.\mvnw.cmd -version
.\mvnw.cmd verify
```

Use o caminho do seu JDK 25. Os testes iniciam PostgreSQL e Kafka locais temporários; não exigem Docker ou servidores previamente instalados. Primeira execução baixa Maven, dependências e binários de teste. `test` executa testes rápidos; `verify` inclui os `*IT` pelo Failsafe.

Para conferir somente a inicialização:

```powershell
.\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=base'
```

`GET /api/v1/health` informa disponibilidade do processo. O perfil `base` não disponibiliza funções de negócio e não verifica a saúde de PostgreSQL/Kafka.

## Executar a API completa

Configure um PostgreSQL vazio dedicado e um emissor OIDC confiável. Nunca use o banco antigo diretamente sem um plano de importação.

```powershell
$env:BANCO_URL='jdbc:postgresql://localhost:5432/gestao_ordens_servico'
$env:BANCO_USUARIO='gestao'
$env:BANCO_SENHA='<senha-do-ambiente>'
$env:SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI='https://<emissor-oidc>'
$env:KAFKA_SERVIDORES='localhost:9092'
$env:NOTIFICATIONS_ENABLED='true'
.\mvnw.cmd spring-boot:run
```

Flyway aplica as migrations. O emissor fornece tokens com `sub` e escopos; Acesso associa esse `sub` a um usuário local ativo e suas frentes. Um administrador com `catalog:write` provisiona esses cadastros pelas rotas de compatibilidade. Nenhuma senha ou token está incluído no repositório. `.env.example` é referência; Spring não carrega esse arquivo automaticamente.

Crie os tópicos `flapa.notifications.v1` e `flapa.notifications.v1-dlt`, com a mesma quantidade de partições. Com notificações desabilitadas, o negócio persiste a outbox e aguarda a ativação do publicador. Para empacotar: `mvnw.cmd verify`; execute o JAR em `target` com Java 25 e as mesmas variáveis.

## Swagger

Com a API iniciada, acesse `http://localhost:8080/swagger-ui.html`.
A especificação está em `/v3/api-docs` e `/v3/api-docs.yaml`.
Use **Authorize** com seu token JWT para executar as operações protegidas.
No perfil `base`, somente o health é documentado. Configure `API_DOCS_ENABLED=false` para desativar a documentação.
Veja o [guia Swagger](docs/swagger-guide.md) para configuração e testes.

## Guias

- [Novo escopo funcional e adaptações a partir das respostas de negócio](docs/mvp-consolidation/product-scope-adaptations.md)
- [Regras de negócio em formato de apresentação](docs/mvp-consolidation/business-rules-presentation.md)
- [Especificação técnica de banco, infraestrutura e deploy](docs/mvp-consolidation/database-infrastructure-deployment.md)
- [Questionário de regras de negócio para consolidar o MVP](docs/business-rules-questionnaire.md)
- [Guia mestre para estudar e apresentar o backend do Saga-senai](docs/guia-mestre-apresentacao-backend.md)
- [Entidades do banco: campos, relações e código arquivo por arquivo](docs/database/entities/README.md)
- [Trilha para iniciantes: Java/Spring, DDD e mapa da codebase](docs/learning/README.md)
- [Estado atual e pendências](PROJECT-STATUS.md)
- [Convenções de commit](docs/commit-guide.md)
- [Features e limites do MVP](docs/features.md)
- [Contrato HTTP e sequência de uso](docs/api-guide.md)
- [Algoritmos e indicadores](docs/algorithms.md)
- [Arquitetura e decisões](docs/architecture.md)
- [Bounded contexts, propriedade SQL e contratos entre módulos](docs/context-map.md)
- [Guia mestre para finalizar a organização arquitetural](docs/architecture-master-guide.md)
- [Todos os arquivos e pastas](docs/project-structure.md)
- [Banco, 3FN e migração](docs/database-guide.md)
- [Modelo aplicado DBML](docs/database/applied-model.dbml) e [Mermaid](docs/database/applied-model.mmd)
- [Modelo alvo expandido DBML](docs/database/target-model.dbml) e [Mermaid](docs/database/target-model.mmd)
- [APK e sincronização offline](docs/offline-guide.md)
- [Execução e operação](docs/operations.md)
- [Validação observada](docs/validation.md)
- [Superprompt](docs/implementation-prompt.md) e [AGENTS.md](AGENTS.md)

O projeto Android e a entrega push dependem de aplicativos/provedores externos e não foram criados neste backend. MTBF/MTTR retornam indisponibilidade explícita: a coleta de falhas e intervalos operacionais ainda pertence ao modelo alvo, conforme [features](docs/features.md).

O radar central em `/api/v1/indicators/radar` usa totais mensais declarados por supervisor, conforme [ADR 003](docs/adr/003-radar-frontend-formulas.md). Calcula MTBF/MTTR pelas falhas resolvidas, disponibilidade, R(t), serie e Pareto. A indisponibilidade citada acima refere-se ao contrato legado `/indicators` e a futura coleta automatica por intervalos.
