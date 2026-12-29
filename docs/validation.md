# Validação observada

## Radar e consultas de ordens - 9 de dezembro de 2026

`mvnw.cmd -o verify`: BUILD SUCCESS, codigo 0. 80 testes (54 rapidos e 26 de integracao), zero falhas/erros/ignorados. Radar: formulas ponderadas, Pareto, R(t), null sem base, persistencia, autorizacao, origem consultavel, replay, conflito e constraints SQL diferidas/imutabilidade. Ordens: equipamento, situacao, periodo semiaberto, metadados e paginas alem do fim. Fase vermelha comprovou ausencia dos headers e rota de coleta 403. O frontend externo foi consultado, sem alteracoes ou teste em navegador. Amostras sao totais mensais declarados; coleta automatica nao foi implementada. Log: target/radar-final-verify.log.


## Contratos para frontend — 9 de dezembro de 2026

Executado `mvnw.cmd -o verify` com Java 25: **BUILD SUCCESS, código 0; 74 testes (50 rápidos e 24 de integração), zero falhas, erros ou ignorados**. PostgreSQL temporário e Kafka embarcado participaram.

Novas regressões comprovam recuperação de ciclo aberto pelo GET da NC para outro verificador, ciclo null após decisão, listagem filtrada por frente/responsável/situação, paginação e recusa de frente não autorizada. O fluxo existente continua rejeitando decisões sobre ciclo antigo. Contratos verificam JWT ausente/inválido, escopo insuficiente, corpo obrigatório, JSON malformado, UUID/parâmetro inválido, erros por campo e esquemas explícitos no OpenAPI. As consultas tipadas também passaram pelos fluxos HTTP existentes.

A fase vermelha falhou por ausência de `cycleId` e do `code` no erro 401. Outro teste detectou ausência da resposta 401 no OpenAPI antes de sua documentação. Não houve validação de navegador ou emissor OIDC externo. Relatório desta execução: `target/frontend-final-verify.log` e relatórios Surefire/Failsafe.

## Histórico

Em 6 de dezembro de 2026, no Windows, foi executado `mvnw.cmd -q clean verify` com Microsoft OpenJDK 25.0.4.1. Resultado: **26 testes, zero falhas, zero erros, zero ignorados**. PostgreSQL temporário real e Kafka embarcado participaram dos testes. O comando também empacotou o JAR.

| Grupo | Quantidade | Comportamentos |
|---|---:|---|
| Arquitetura | 4 | Domínio/aplicação independentes, módulos sem ciclos, contratos públicos entre módulos |
| Ordem de serviço | 4 | Cancelamento válido, motivo, instante e transição repetida |
| Pendências | 4 | Obrigatoriedade, evidência, observação e NA |
| Manifesto | 2 | UTF-8, separadores/nova linha, determinismo e conteúdo truncado |
| Health/base | 2 | Health público e bloqueio de negócio no perfil base |
| PostgreSQL/migrations | 1 | Aplicação do schema e exportação do modelo efetivo |
| Fluxos HTTP/PostgreSQL/Kafka | 9 | Abertura repetida, isolamento, versão, lote/checklist/PDF/agenda, retificação/evidência/tratamento, sync, Kafka, indicadores e cancelamentos concorrentes |

Foram observadas fases vermelhas de comportamento antes da implementação em cancelamento, pendências, relatório, retificação/consulta de notificações/painel e agenda. Por exemplo, o relatório retornava 403 antes da rota, a consulta de notificações/painel retornava 404 e a selagem da retificação duplicava a NC e recebia 409. Após implementação, os cenários passaram. Refatoração do tratamento para application/repository preservou os testes de comportamento.

Relatórios de execução são artefatos de build, regenerados em `target/surefire-reports` e `target/failsafe-reports`. Logs de fases intermediárias não são fonte de verdade permanente e podem ser eliminados por `clean`.

Não foram executados testes reais de APK, push externo, configuração do emissor OIDC, importação de dados legados, carga de produção, queda de broker durante publicação ou replay operacional de DLT. O broker de teste pode emitir logs de encerramento/liberação de arquivos no Windows; a verificação dos resultados foi feita pelos relatórios e pelo código de saída do Maven, não pela ausência de texto de erro no encerramento.

O alvo DBML foi validado com `@dbml/cli`; os diagramas são gerados e as referências simples verificadas pelo script Python. As migrations são a evidência das constraints/triggers que o diagrama não expressa.

## Integração Swagger — 7 de dezembro de 2026

Executado `mvnw.cmd -q clean verify` com Java 25 após a integração springdoc 3.2.1: **30 testes, zero falhas, zero erros, zero ignorados**. A suíte inclui os 26 testes anteriores e quatro cenários adicionais de documentação: dois de disponibilidade/configuração da UI e JSON, um de desativação e um de contrato completo/autorização no contexto com banco e Kafka.

Os dois testes iniciais de Swagger falharam com HTTP 403 antes da implementação. O teste de cobertura das operações também detectou uma colisão de nome entre o DTO Operation do sync e a anotação Swagger; corrigida com referência explícita à anotação, seguida de compilação limpa.

A integração verifica todas as rotas e métodos HTTP dos controllers registrados, seus resumos, esquema Bearer, health público, multipart e PDF binário. Também verifica 401 para negócio sem token e 403 para escrita sem escopo. A especificação gerada fica em `target/openapi.json`. Os testes rápidos servem HTML, JavaScript e configuração da UI via MockMvc; não foi realizada inspeção visual em navegador.
