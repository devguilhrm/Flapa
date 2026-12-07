# Validação observada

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
