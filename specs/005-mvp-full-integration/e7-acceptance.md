# Aceite E7 — notificações e configurações

Gate concluído em 27/12/2026 na branch `feature/005-full-mvp-integration`. E1–E6 preservadas. Encerrados INT075–INT081, UI035–UI036 e o restante de UI038: **90 de 150 IDs concluídos e 60 abertos**. Este aceite encerra a E7 e a Onda 1; a próxima entrega é E8, ainda não iniciada.

## Comportamento entregue

A caixa interna `/notificacoes` recebe fatos por outbox → Kafka → inbox, conserva destinatários UUID e frente histórica e oferece filtro, paginação, contador e leitura explícita/idempotente. Conclusão com NC destaca a criticidade e preserva OS/revisão/NC exatas. Abertura/tratamento de NC, atribuição, pedido/decisão da agenda, decisão de uso, documento e conflito de sincronização possuem audiência e origem documentadas em [e7-events.md](e7-events.md).

Negócio/auditoria/outbox compartilham a transação do proprietário. Documento novo e aviso são atômicos; reemissão recupera o PDF. Conflito de sync acompanha o recibo, sem anunciar aplicação; sua identidade considera dispositivo/operação. Decisão de uso após transferência conserva sua própria frente, sem reescrever a inspeção de fundamento. Consumidor valida origem e deduplica identidade/carga; relay preserva ordem por agregado e tentativas duráveis.

Preferências centrais são privadas/versionadas por ator. Avisos no sistema controla o contador automático do cabeçalho, mantendo caixa/histórico. Resumo conta inspeções centrais autorizadas; não promete envio externo. Tema é visual/local; autosalvamento comum é segregado por ator/frente. Configurações tratam conflito, falha de consulta e resultado parcial servidor/navegador. Respostas antigas não iniciam novas consultas nem gravam preferências locais de outro contexto.

A revisão final encontrou e corrigiu a preferência comum impedindo a gravação da cópia offline preparada. Essa cópia agora sempre preserva respostas/observações em armazenamento/fila duráveis, mesmo com o autosalvamento desligado; o modo central comum continua exigindo salvamento manual quando desligado. A regressão foi demonstrada vermelha em navegador e teste de hook antes da alteração de produção e verde depois.

## Evidência por ID

| ID | Evidência de aceite |
| --- | --- |
| INT075 | Matriz e7-events.md e contratos públicos dos proprietários; NotificationIntegrationIT/SchedulingIntegrationIT validam destinatários UUID, severidade, frente e origem; navegador abre NC e programação exatas. Legado sem audiência não consulta gestores atuais para inventar destinatários. |
| INT076 | NotificationPipelineIT comprova rollback de negócio sem evento órfão e queda após envio/antes do commit da marcação. NotificationIntegrationIT prova falha de outbox desfazendo PDF, replay documental, conflito sync único e decisão de uso após transferência. |
| INT077 | Pipeline real habilitado nos E2Es e NotificationPipelineIT, com Kafka/PostgreSQL embarcados. Produtor apontado a endereço inacessível preserva backlog/tentativas; recuperação entrega uma vez. Dois relays não ultrapassam versão anterior não confirmada. Offset aguarda commit da inbox. |
| INT078 | Caixa acima de 100 avisos tem totais/paginação/filtros autorizados no PostgreSQL. caixa.test.tsx prova controles/URL, reinício da paginação, limpeza e conversão de Recife para UTC. E2E demonstra badge, destaque crítico de 4 px, leitura e links reais para NC/programação/revisão. |
| INT079 | Marcação de leitura preservada após recarga e reenvio; outro destinatário recebe 404. Polling real faz aviso novo aparecer na lista já aberta. Testes de interação descartam consultas atrasadas, evitam sobreposição e recuperam falha; sino não usa preferência do ator anterior. Troca real de ator na mesma sessão preserva isolamento. |
| INT080 | Preferências centrais, nome/perfil da sessão, tema e autosalvamento locais têm efeitos e mensagens definidos. Regressões de conflito/quota/consulta/restauração e contexto passaram. Navegador comprova tema após recarga, preferência local por ator e restauração central. Continuidade preparada sobrevive ao reinício sem rede com autosalvamento desligado. |
| INT081 | Kafka real comprova indisponibilidade/recuperação, duplicação após ACK, commit antes do offset e DLT/replay com identidade/carga originais. Inbox/caixa/leitura são estados distintos; não há alegação de push/e-mail entregue. |
| UI035 | Abas Usuário/Inspeções/Sistema, nome/perfil reais, tema, autosalvamento, salvar/restaurar e retry foram revisados. Erro central conserva edição; erro local após ACK informa parcialidade e conserva versão. Sem consulta válida, salvar/restaurar ficam indisponíveis. |
| UI036 | Desligar avisos remove o contador automático e mantém a caixa; ligar resumo mostra contagens centrais. Restauração repõe valores sem alterar outro ator. Tema persiste após recarga e autosalvamento não retira a garantia da cópia preparada. |
| UI038 | Recorte de liberação já concluído na E6 (e6-acceptance.md) somado à caixa/navegação E7. E2E conjunto conserva verificação independente, reinspeção, bloqueio/liberação e replay; avisos abrem registros por UUID sem confundir conclusão, correção e liberação. |

## Validações observadas sobre o estado final

| Execução | Resultado | Evidência local |
| --- | --- | --- |
| Maven `verify` em Java 25 | 60 Surefire + 100 integrações; zero falhas/erros/skips; BUILD SUCCESS | target/e7-close-backend.log |
| Suíte web completa em Node 22 | 489 testes em 99 arquivos aprovados | target/e7-close-web.log |
| Maven `MvpBrowserE2E` (dois métodos) | 2 E2Es aprovados, zero falhas/erros/skips; Spring/PostgreSQL/Kafka/Chromium reais | target/e7-close-browser.log; target/e2e/notificacoes.log; target/e2e/node.log |
| `npm --prefix frontend run build` | Tipagem (`tsc --noEmit`) e build Vite aprovados após a correção final | target/e7-close-build.log |
| `npm --prefix frontend run lint` | Formatação e arquitetura aprovadas; 385 arquivos fiscalizados | target/e7-close-lint.log |
| Regressões afetadas de execução/caixa | 26 testes aprovados; teste vermelho da cópia preparada observado antes da correção | target/e7-close-affected-green.log; target/e7-close-offline-preference-unit-red.log |

O roteiro conjunto anterior foi reexecutado com populações independentes no banco temporário exclusivo da classe. A assertiva de uma única conclusão permaneceu intacta. O roteiro operacional completo passou, incluindo 105 equipamentos, publicação/agenda/execução, PDF/retificação, correção/liberação e continuidade offline com reinício de processo, arquivos, quota, duas abas, perda de ACK, recibos e conflito.

Capturas reais em target/e2e/notifications-{390,768,1440}.png e notifications-dark.png foram revisadas. Os três tamanhos não apresentaram overflow horizontal. Arquivos de logs, imagens e bancos são temporários/ignorados; testes e roteiros são versionados. Nenhum teste pulado ou execução interrompida foi contado como aprovação.

## Decisões e limites preservados

- Canal é interno. Persistido na outbox, publicado no broker, disponível na caixa e lido são fatos diferentes; push externo/e-mail não fazem parte do MVP aceito.
- Compatibilidade legada mantém apenas ServiceOrderOpened sem recipientIds → actorId; outros fatos antigos são processados sem criar avisos retroativos. Frente de origem vem do registro histórico, e occurredAt/aggregateId ausentes permanecem nulos. Essa política e o replay foram comprovados por integração.
- Autorização é revalidada ao consultar/abrir origem; revogação posterior pode impedir acesso. Seleção operacional do ADR005 continua sem prova de identidade; não foi criada autenticação com senha/OIDC.
- Nenhuma migration ou dependência foi criada/alterada neste fechamento. V1–V34, conteúdo/arquivos/hashes históricos e protocolos existentes foram preservados. Não há novo caminho de escrita entre módulos privados.
- A correção da preferência não encerra o offline integral da E11. E8–E12 conservam seus próprios aceites; CI remoto/deploy/backup e infraestrutura produtiva não são declarados homologados por esses testes.
- Preview persistente não foi reiniciado; os gates usaram ambientes isolados. `package-lock.json` preexistente da raiz permanece fora dos commits. Commits locais por responsabilidade, sem push.
