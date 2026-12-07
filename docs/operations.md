# Execução, testes e operação

## Ambiente

JDK 25, Maven Wrapper e conectividade para baixar dependências. Na máquina utilizada foi encontrado `~/.jdks/ms-25.0.4.1`; o Java padrão do shell era 17, portanto selecionar `JAVA_HOME` é necessário. Não alteramos a instalação global.

```powershell
$env:JAVA_HOME="$env:USERPROFILE/.jdks/ms-25.0.4.1"
.\mvnw.cmd -version
.\mvnw.cmd test
.\mvnw.cmd verify
```

Surefire executa `*Test`, Failsafe executa `*IT` durante `verify`. Os testes de integração iniciam PostgreSQL temporário usando Zonky e um broker Kafka embarcado. Podem precisar de vários minutos no primeiro download/inicialização. Não apontam para o banco do usuário. `clean` remove artefatos em `target`; não execute limpeza contra diretórios de dados externos.

`PostgresMigrationIT` exporta o modelo aplicado para `target/applied-model.dbml`. Relatórios XML/texto ficam em `target/surefire-reports` e `target/failsafe-reports`. O JAR executável fica em `target/gestao-ordens-servico-0.0.1-SNAPSHOT.jar`.

## Configuração do servidor

| Variável | Uso |
|---|---|
| `BANCO_URL` | JDBC PostgreSQL do ambiente |
| `BANCO_USUARIO` | Usuário dedicado |
| `BANCO_SENHA` | Segredo fornecido pelo ambiente |
| `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI` | Emissor OIDC confiável |
| `KAFKA_SERVIDORES` | Endereços do broker |
| `API_DOCS_ENABLED` | Ativa Swagger/OpenAPI; padrão true |
| `NOTIFICATIONS_ENABLED` | Ativa relay, listener e agendamento; padrão false |

Variáveis Spring adicionais configuram TLS/SASL de Kafka, truststores, issuer/audience, portas e observabilidade conforme o ambiente. Não usar o perfil `base` como API produtiva. Seu health é liveness do processo, não readiness das dependências. Não há conta/senha padrão de aplicação.

## Kafka

Tópicos `flapa.notifications.v1` e `flapa.notifications.v1-dlt`, mesmo número de partições. Grupo `flapa-notification-inbox`. Outbox persistida com o negócio; relay seleciona apenas o primeiro evento ainda não publicado de cada agregado, usando `FOR UPDATE SKIP LOCKED`. Chave Kafka é o agregado. A espera por ACK é limitada; falha mantém o evento e aumenta tentativas. Producer usa `acks=all` e idempotência, mas a garantia de negócio continua sendo pelo ID do evento.

Listener grava inbox e notificações na mesma transação; o offset é confirmado após o retorno do processamento. Retry usa três retentativas com intervalo de dois segundos; depois publica no DLT. Falha no envio ao DLT não deve ser considerada processamento concluído. O teste comprova envio e replay idempotente; não comprova todos os cenários de desastre do cluster ou replay de DLT.

Destinatários atuais: ator, criador da ordem e responsáveis das NCs da ordem, deduplicados e ainda ativos/autorizados na frente. Essa política pode gerar uma notificação para mais de uma pessoa; leitura é privada. Não existe integração de push externo nesta versão.

Consultas operacionais, executadas por administradores autorizados:

```sql
select count(*) as pendentes, min(criado_em) as evento_mais_antigo
from evento_saida where publicado_em is null;

select tipo_evento, count(*), max(tentativas)
from evento_saida where publicado_em is null group by tipo_evento;
```

Replay deve manter o `eventId` original. Não truncar inbox/recibos em produção para forçar reprocessamento. A chave `(agregado_id,versao_agregado)` protege identidade da emissão. A ordenação é por agregado, não global entre ordem, revisão e NC.

## Dados e recuperação

Fotos e PDFs residem em PostgreSQL nesta versão. Dimensionar armazenamento/backups para os bytes, testar restauração, proteger transporte e acesso ao banco. Uma evolução para object storage precisa preservar hashes, autorizações e atomicidade do aceite por estado, sem publicar evidência antes de confirmar bytes.

Provisionar o emissor e tópicos, aplicar migrations em homologação, validar token real e isolamento entre frentes, configurar backup e observar backlog antes de disponibilizar o serviço. Isso é preparação de ambiente, não uma implantação realizada nesta tarefa.

Revogar dispositivo consiste atualmente em registrar `revogado_em` no cadastro por procedimento administrativo controlado. Não há endpoint de administração dessa operação. Recebimentos posteriores são negados; dados já existentes em um dispositivo offline dependem da segurança e da política do APK.
