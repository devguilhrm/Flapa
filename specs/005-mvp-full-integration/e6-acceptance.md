# Aceite da E6 — correção, reinspeção e liberação

Retomada do checkpoint 313c2a0 na branch feature/005-full-mvp-integration. A E6 conclui o tratamento central e a decisão de uso, mantendo a prioridade seguinte em E7 (notificações/configurações). **Gate aprovado em 26/12/2026: 80 IDs concluídos e 70 abertos, dos 150 originais.**

## Comportamento entregue

Lista e detalhe de NC usam IDs, versões e ciclos centrais. Gestor atribui pessoa/prazo; o técnico atribuído encontra a correção na agenda e submete descrição, foto PNG/JPEG verificada ou justificativa de impossibilidade para NC alta/crítica. Submissão congela o material. Outro gestor aprova/reprova o ciclo corrente; ciclo antigo e autoverificação são recusados. Nova tentativa conserva foto, ação, executor, decisão e instantes anteriores. O detalhe por UUID permite consultar e baixar a foto original sem depender do estado do navegador anterior.

A reinspeção exige outra inspeção concluída, revisão corrente selada/confirmada e resposta conforme do mesmo equipamento/item. Vínculo explícito único preserva resultado e autoria; resposta conforme não relacionada não resolve a NC. O vínculo não substitui a decisão independente sobre o ciclo.

A decisão de uso exige gestor, motivo, versão do equipamento e revisão corrente selada. É independente da conclusão técnica e do encerramento da NC. NC alta/crítica ativa impede liberar; resolver o impedimento ou reativar o cadastro não reaproveita liberação superada. Histórico/snapshot são imutáveis, auditados e autorizados por frente histórica. Equipamento, execução e detalhe de NC consultam o mesmo estado efetivo. Comando local persiste antes do envio, sob exclusão entre abas, e conserva UUID/carga no replay após perda de ACK e recarga.

Ocorrência e NC têm consultas e populações diferentes: a primeira identifica resposta/revisão/vínculo, incluindo resposta ainda sem NC; a segunda é a entidade única de tratamento. Filtros centrais precedem contagem/paginação. A interface percorre todas as páginas, recupera critérios pela URL e abre a NC/revisão exata. Resumo de NC identifica a população completa da frente, sem confundir recorte da lista.

## Rastreabilidade

| ID | Prova principal |
| --- | --- |
| INT002 | Decisões aceitas na spec; NA/publicação/medidores preservados pelas regressões E3/E5; liberação/reinspeção comprovadas na E6 |
| INT026 | Estados patrimonial/disponibilidade/operação preservados; liberação separada ligada aos consumidores e histórico |
| INT059 | TreatmentController/Service/Repository, TratamentoCentral, correções atribuídas e acesso por URL |
| INT060 | GET service-orders/occurrences versus nonconformities; filtros/páginas/totais, 105 NCs e identidade de ocorrência por revisão |
| INT061 | Perfil de gestor, atribuição de usuário provisionado, prazo, ator central e falha sem sucesso local |
| INT062 | V31, foto/justificativa congeladas por ciclo, bytes verificados e downloads autorizados |
| INT063 | Revisão por cycleId/expectedVersion, outro verificador, ciclo antigo recusado e nova tentativa preservada |
| INT064 | V33, candidatas qualificadas, vínculo único, replay e resultado conforme sem fechamento automático |
| INT065 | Ações/decisões/autores/instantes de todas as tentativas recuperados em outra sessão |
| INT066 | V32, decisão com UUID/motivo/versão/snapshot/auditoria/outbox; concorrência, impedimento e reativação |
| INT067 | Painel público de liberação na ficha, execução e detalhe; técnico conclui inspeção bloqueada |
| INT068 | Roteiro real de reprovação → nova tentativa → aprovação → liberação separada, com ACK perdido e recarga |
| UI029 | Abas de OS preservadas; NC/ocorrências com projeções específicas, filtros centrais, período, totais e URLs |
| UI030 | Atribuição, submissão/foto, tentativas, revisão independente, vínculo e decisão de uso pela interface |

UI038 tem seu recorte de liberação concluído; avisos continuam na E7, sem encerrar esse ID transversal. A E9 ligará cards da Visão Geral à mesma URL de NC da E6. E7/E8/E9 não foram implementadas nesta entrega.

## Validação

- Web: 472 testes em 96 arquivos, zero falhas (target/e6-gate-web.log).
- Tipagem/build aprovados; lint e arquitetura aprovaram 375 arquivos (target/e6-gate-types.log, e6-gate-build.log, e6-gate-lint.log).
- PostgreSQL selecionado aprovou reinspeção/vínculo e contagem distinta de ocorrências (target/e6-reinspection-verified.log, e6-occurrences-green.log).
- Concorrência e SQL direto aprovaram uma decisão aceita/outra conflitante, recusa de liberação com NC alta/crítica, snapshot adulterado, imutabilidade e bloqueio após reativação (target/e6-release-concurrency.log). A regressão completa final acrescenta acesso histórico após transferência e recusa de técnico no perfil MVP.
- Verify completo: 60 Surefire + 87 integrações Failsafe, zero falhas/erros/skips; inclui OpenAPI, arquitetura, PostgreSQL e Kafka (target/e6-gate-backend-final.log). O gate anterior identificou operações sem resumo OpenAPI; as rotas foram documentadas e a regressão passou.
- Regressão do link de origem: falhou ao abrir a revisão corrente e passou ao preservar sourceRevisionId (target/e6-source-revision-red.log, e6-source-revision-green.log).
- Conferência final: 19 integrações aprovadas, incluindo imagem binária no OpenAPI, ocorrência sem NC e origem preservada após retificação (target/e6-final-contracts.log).
- Seleção web após o ajuste final: 91 testes/26 arquivos; tipagem, build e lint/arquitetura aprovados (target/e6-final-affected-web.log, e6-final-types.log, e6-final-build.log, e6-final-lint.log).
- E2E final aprovado: 1 MvpBrowserE2E, zero falhas/erros/skips (target/e6-browser-final.log). Confirma filtros/URL, origem exata, foto e ACK perdido, duas tentativas, vínculo conforme sem fechamento implícito, decisão de uso separada e replay idêntico após recarga com duas decisões únicas. Preserva as regressões de agenda/frota/offline. Capturas treatment-390.png, treatment-768.png e treatment-1440.png em target/e2e; sem rolagem horizontal. Tentativas anteriores com seletores incorretos do roteiro foram corrigidas; não foram tratadas como aprovação.

Migrations V1–V32 preservadas; V33 é nova, sem backfill ou vínculos inventados para o legado. Não houve dependência nova de produção nem alteração do protocolo offline. O package-lock.json não rastreado da raiz foi preservado e fica fora dos commits. Logs e capturas em target são artefatos locais ignorados; os roteiros versionados reproduzem as evidências.

Commits de implementação: `2096906` (backend/contratos) e `dfebccc` (frontend/E2E). Checkpoint e rastreabilidade registrados em commit documental separado. Sem push.
