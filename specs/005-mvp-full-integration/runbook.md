# Execução da integração em desenvolvimento

O runtime ainda está em integração. Seleção de ator e diretório estão disponíveis; as demais telas não estão homologadas com a API. Não usar dados de exemplo como prova de persistência central.

## Backend

Java 25, PostgreSQL disponível e variáveis BANCO_URL/BANCO_USUARIO/BANCO_SENHA conforme `.env.example`. O arquivo de exemplo não é carregado automaticamente pelo Spring. No PowerShell, configure as variáveis no processo e execute:

```powershell
./mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=mvp-no-auth' '-Dspring-boot.run.arguments=--app.mvp.bootstrap.enabled=true'
```

O opt-in de bootstrap cadastra apenas Gestor MVP, Técnico MVP e Frente MVP. Pode ser repetido; não sobrescreve nomes, perfis nem reativa usuários existentes. Não cria equipamentos, inspeções ou métricas de exemplo. Conflitos de identidade/código preexistentes devem ser resolvidos explicitamente, sem substituir dados. Remova o argumento de bootstrap após a preparação inicial. A migration V13 acrescenta o perfil operacional em tabela separada e usuários antigos sem perfil explícito aparecem como técnicos.

`GET /api/v1/mvp/directory` lista usuários ativos, perfil operacional e frentes, sem senha, token ou ator previamente escolhido. Nos contratos operacionais seguintes, enviar `X-Actor-Id` com o UUID selecionado. O nome de usuário e seu perfil são declaratórios; não comprovam identidade. O perfil autenticado existente continua separado.

## Frontend

Use Node 22 e instale dependências com `npm ci` dentro de `frontend`. Copie os valores necessários de `frontend/.env.example` para o arquivo local de ambiente; o padrão já usa `/api/v1` e proxy do Vite para `http://127.0.0.1:8080`. Rode `npm run dev` e abra a URL informada pelo Vite. Para demonstração isolada, configurar explicitamente `VITE_DATA_MODE=demo`; esse modo não é homologação da integração.

A seleção operacional é salva por aba e revalidada no diretório central ao restaurar sessão. Um usuário sem frente vinculada não pode continuar. Falha de rede não apaga automaticamente a seleção salva. A saída remove o ator do transporte.

## Verificações

Backend: `./mvnw.cmd verify`. Frontend: `npm run lint`, `npm run build`, `npm run test:run`. Os testes não substituem o teste de navegador contra a API real nem validam implantação externa. Consulte `progress.md` para resultados observados e tarefas ainda pendentes.

## Topologia, CORS e timeout

O proxy Vite encaminha `/api` ao Spring e mantém uma origem no navegador. Usa `changeOrigin=false` para preservar o Host da chamada: a forma abreviada com target em string substituía Host e provocava 403 CORS em POST real do navegador. `API_PROXY_TARGET` é configuração do servidor de desenvolvimento; não é incorporada à aplicação publicada. `VITE_API_BASE_URL` é resolvida no build. Para publicação na mesma origem, mantenha `/api/v1` e configure o proxy reverso para o Spring, preservando Host e incluindo fallback SPA para navegação direta. Essa publicação ainda não foi homologada.

Quando API e web usarem origens diferentes no perfil MVP, definir `HTTP_ALLOWED_ORIGINS` com origens exatas separadas por vírgula. Sem configuração, nenhuma origem cruzada é liberada. GET/POST/OPTIONS aceitam X-Actor-Id, Content-Type e Accept; os headers de paginação e Content-Disposition são expostos. Não são enviados cookies. O perfil autenticado mantém sua configuração separada.

O cliente interrompe requisições sem resposta após 30 segundos. Timeout de escrita não comprova rollback: consulte o resultado pela identidade original antes de reenviar. Falha de rede e resposta HTML/JSON inválida geram erros operacionais tipados.

## Teste de navegador versionado

Com dependências frontend instaladas e Chrome disponível, execute na raiz:

```powershell
.\mvnw.cmd '-Dit.test=MvpBrowserE2E' verify
```

Se Node 22 não estiver no PATH, acrescente `-De2e.node=C:\caminho\node.exe`. O teste inicia Spring, PostgreSQL temporário e Vite, seleciona ator, cria referências/equipamento, recarrega, baixa e reativa. Também abre contextos distintos de gestor/técnico para reservar, solicitar/decidir cancelamento e reprogramar, preservando os UUIDs. Prepara a execução pela API real e abre o checklist em modo API pelo controle da tela. Remove foto com motivo, perde deliberadamente a resposta após o commit central, reenvia sem duplicar, recarrega e envia a substituta pelo input de arquivo. Registra preparação e leituras exatas, perde a resposta depois do commit e recupera o recibo/conteúdo em outra sessão. Consulta a foto selada, baixa bytes e compara hash, repetindo a consulta após recarga. Confere foco, layout em 390/768/1440 px, tema escuro, contraste da resposta e bloqueio de retirada após selagem. Emite PDF, retifica e confere identidade/hash do novo documento e do anterior baixado pela agenda. A E5 acrescentou preparação explícita da mesma revisão para continuidade offline e abertura avulsa pela tela com recuperação do ACK. O roteiro offline reinicia o processo sem rede e verifica snapshot, fotos/fila IndexedDB, quota, duas abas, recibos, conflito, exportação e descarte. Evidências finais em e5-acceptance.md. Banco temporário é encerrado ao final. Logs e capturas ficam em `target/e2e`, sem versionamento. A E7 habilita Kafka embarcado nesse teste e acrescenta notificationsUseRealKafkaAndContextualInbox, com caixa, leitura, preferências e origem reais. Isso não comprova AC01–AC17 integralmente; backup/deploy e offline residual permanecem nas entregas próprias.

Em POSIX com Chromium do Playwright, use Node 22, execute
`npx --no-install playwright install chromium` em frontend e configure
`E2E_BROWSER_CHANNEL=chromium` ao executar `./mvnw -Dit.test=MvpBrowserE2E verify`.
`PLAYWRIGHT_BROWSERS_PATH` pode apontar a um diretório de ferramentas temporário;
use o mesmo valor na instalação e na execução. O CI usa esse canal explicitamente.

Para validar só a seleção de contexto (E1) em POSIX, com Node 22 e um navegador já instalado:

```bash
FLAPA_E2E_SCOPE=contexto ./mvnw -Dit.test=MvpBrowserE2E verify
```

Para usar o Chromium gerenciado pelo Playwright, configure `E2E_BROWSER_CHANNEL=chromium`. Quando o navegador estiver numa pasta de cache alternativa, passe `PLAYWRIGHT_BROWSERS_PATH` com o mesmo caminho da instalação. O recorte usa Spring e PostgreSQL temporários e preserva o fluxo completo como padrão quando `FLAPA_E2E_SCOPE` está ausente.

## Navegador de notificações — E7

O teste `MvpBrowserE2E#notificationsUseRealKafkaAndContextualInbox` executa `FLAPA_E2E_SCOPE=notificacoes` com Spring/PostgreSQL/Kafka/Chromium reais. O fluxo completo anterior permanece em `operationalFrontendUsesRealBackendAndDatabase`. Execute os dois métodos com `-Dit.test=MvpBrowserE2E`; use Node 22 e `E2E_BROWSER_CHANNEL=chromium`/`PLAYWRIGHT_BROWSERS_PATH` conforme a instalação local. Logs separados em target/e2e/node.log e notificacoes.log; capturas notifications-390/768/1440.png. O build Vite é gerado pelo próprio roteiro, sem fixtures no modo operacional. A matriz dos eventos está em e7-events.md.


## Operação do canal interno

Configure `NOTIFICATIONS_ENABLED=true` e `KAFKA_SERVIDORES` no processo do backend, conforme .env.example; o arquivo .env de exemplo não é carregado automaticamente. Com o relay desabilitado, negócio/outbox continuam duráveis, mas não se deve esperar entrega automática à caixa. Tópico configurado: `flapa.notifications.v1`; DLT do consumidor: `flapa.notifications.v1-dlt`. Provisionamento/permissões do broker real pertencem ao ambiente de execução.

Para diagnosticar backlog no banco autorizado: `select count(*),min(criado_em),max(tentativas) from evento_saida where publicado_em is null`. Publicação não equivale a leitura; verificar evento_processado/notificacao e o estado de leitura separadamente. Replay da DLT conserva a chave e a carga originais, incluindo eventId; corrigir a causa antes de reenviar. A prova automatizada desse percurso está em NotificationPipelineIT.

O navegador E7 também comprova tema após recarga e restauração de preferências. O roteiro operacional verifica a cópia preparada com autosalvamento comum desligado; essa opção não dispensa gravar snapshot/arquivos/fila nem confirma envio central. Resultado final e comandos realmente executados estão em e7-acceptance.md/progress.md.
