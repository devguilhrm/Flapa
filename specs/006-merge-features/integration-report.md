# Relatório da Feature 006 — união da 004 com a 005

Data: 29/12/2026. Destino: `feature-006-merge-features`. Referência visual incorporada: `origin/feature-004`, `8952ec7`. Base operacional preservada: `1444b70` da 005 local. Publicação não solicitada: sem push/PR.

## Resultado incorporado

A interface recebeu os seletores compartilhados, ícones, relevo das abas, detalhes recolhíveis, ajustes de gráficos e filtros do Radar, navegação mensal sincronizada, curvas/interpolação, animações de entrada, painel do checklist por pergunta com gesto e transição, reset de rolagem, refinamentos de filtros da frota e ações de cards da 004. Agenda mantém clique/teclado com arraste desativado conforme o refinamento original. Inspeções recebem panorama, filtros e resultados separados, resumo de NC, detalhes e ações laterais; gestos não substituem botões/teclado.

O conteúdo comum das branches tinha hashes diferentes: `1cd7a3d` (005) e `fb144d0` (004) foram comparados e são idênticos em frontend, docs, specs, Java produtivo e testes Java. O merge bruto produzia conflitos add/add artificiais. Foi mantido o vínculo de merge com a 004 e conciliada a diferença real a partir desse conteúdo comum. Os 11 conflitos reais, dependências, decisões e evidências estão em [tasks.md](tasks.md).

## Integrações preservadas

| Capacidade | Garantia preservada na 006 | Evidência executada |
| --- | --- | --- |
| Identidade e permissões | Seleção operacional por ator/frente no MVP, perfil JWT separado, rotas por papel e respostas antigas descartadas ao trocar contexto | Gates Java, App/contexto, E2E com gestor/técnico |
| Frota | Referências UUID, consultas e filtros centrais, paginação, histórico, cadastro/escrita/versão, baixa/reativação, transferência e estados | Cadastro central web, 105 equipamentos no E2E e integrações PostgreSQL |
| Checklist publicado | Catálogo, autoria, rascunho privado, publicação imutável, perguntas/regras/instruções preservadas | Gates e fluxo de publicação existente |
| Execução | Início/retomada por programação ou avulsa, respostas/fotos/preparação centrais, selagem, confirmação, PDF, atendimento e retificação histórica | MvpBrowserE2E operacional e integrações de execução/documentos |
| NC e ocorrências | Projeção central por resposta separada da NC; consulta por UUID; atribuição, evidência, ciclos, verificação independente, reinspeção e decisão de uso separada | Testes centrais e E2E de duas tentativas, aprovação/liberação e ACK perdido |
| Consultas | Filtros na URL e no servidor, carregamento, erro/retry e atualização após gravação. Situações/gestos coerentes com o modo | Sete testes de consulta central e E2E de registro fora da primeira página, com exatamente uma OS e link preservado após recarga |
| Offline | IndexedDB, bytes, fila e recibos segregados, shell público, versões/UUIDs, duas abas, conflito e exportação/descarte explícitos | Roteiro real com processo reiniciado sem rede, fotos, quota, ACK perdido e replay; autosalvamento comum desligado não desativa a cópia preparada |
| Notificações/configuração | Outbox → Kafka → inbox, audiência, links de origem, leitura privada, polling, preferências versionadas e resumo central | NotificationPipelineIT/NotificationIntegrationIT e segundo E2E real com Kafka |
| Transporte/build | Contratos HTTP existentes, multipart/Blob/erros/cancelamento, Node 22, proxy configurável e Host preservado, shell offline | Testes existentes, build, teste do config e E2E |

Não houve alteração em Java, `pom.xml`, migrations V1–V34 ou contratos HTTP/eventos. O teste E2E foi adaptado somente aos nomes acessíveis de `input type=search` e ao novo grupo de resultados que separa os cinco cards de resumo da população de OS; as assertivas de dados, contagem, UUID, navegação e persistência continuam exigidas.

## Semânticas conciliadas

**Ocultação:** a ação informa Ocultar nesta sessão. Não envia DELETE nem cancela OS/NC; modifica a consulta da aba por modo/ator/frente. SessionStorage não importa a antiga preferência global em localStorage. Logout limpa apenas ocultações; filas/cópias offline são preservadas. Totais centrais e Últimas ocorrências mantêm sua população. Desfazer e Mostrar registros ocultos permitem recuperação, inclusive após remontagem. Falha de armazenamento conserva o card e mostra erro.

**Limpar resposta:** no demonstrativo, limpar descarta texto e nome do arquivo fictício, conforme a 004. No integrado, a seleção é limpa conservando observação, identidade e referências de evidência da 005. Isso não exclui resposta nem foto no servidor: o contrato de lote altera somente itens enviados e retirada de foto continua explícita, versionada, com motivo/auditoria. Selecionar outra condição e salvar continua atualizando a resposta. Autosalvamento, arquivos pendentes, fila imutável e recuperação de ACK da execução não foram substituídos. A retirada do rodapé na apresentação demonstrativa não removeu o salvamento explícito do modo integrado.

**Origem dos gráficos:** o Radar mostra Dados demonstrativos e Integração central pendente acima dos indicadores; mantém fórmulas e períodos do ADR 003. Não declara integração da E10. A Home e os demais fluxos conservam a distinção entre fontes locais e centrais da 005.

**Responsividade/acessibilidade:** em telas estreitas, abas e resumos empilham para preservar palavras e alvos de 44 px. Mostrar ações fica visível e clicável, com alternativa de teclado e gesto. Conteúdo fechado continua fora da navegação; Escape restaura foco. Temas e movimento reduzido usam os tokens existentes.

## Auxiliares avaliados

- `.work`: capturas/scripts temporários da 004, sem consumidor produtivo; excluídos.
- Pacotes `.agents` da 004: referências/catálogos de ferramentas de design, sem imports do produto; excluídos.
- React duplicado na raiz `src/`: não é a entrada do Vite; excluído. Java permanece em `src/main`/`src/test/java` e React em `frontend/src`.
- `qcls`: saída de terminal/histórico Git, sem consumidor; excluído.
- Backup local e script de restauração do Radar: snapshot não versionado ausente; script não incorporado. O guia histórico foi corrigido para não instruir restauração inexistente.
- Placeholders sem código não foram acrescentados. Recursos importados pela UI e referência de accordion foram preservados.
- `package-lock.json` preexistente da raiz foi preservado byte a byte, sem commit. O lock efetivo do produto está em `frontend/`.

## Validação observada

Ambiente: Java 25.0.5.1, Maven Wrapper 3.10.2, Node 22.24.0 e Chromium Playwright v1259, PostgreSQL/Kafka embarcados reais. Dependências instaladas pelo lock combinado. Evidências temporárias em `target/merge-006/` e `target/e2e/`, fora do Git.

| Verificação | Resultado |
| --- | --- |
| Regressões de ocultação contextual e limpeza integrada | 3 falhas esperadas antes, depois aprovadas; suíte afetada com 5 aprovações |
| Regressões de salvamento explícito e restauração após remontagem | 2 falhas esperadas antes, depois aprovadas; 38 testes afetados/4 arquivos aprovados |
| Consultas centrais | 7 aprovados, incluindo filtro NC enviado ao servidor, preservação dos critérios da outra seção, erro visível sem exemplos e retry |
| `./mvnw -o -Daether.syncContext.named.factory=rwlock-local '-DargLine=-Xmx768m -Dspring.test.context.cache.maxSize=2' verify` | BUILD SUCCESS: 60 Surefire + 100 Failsafe, zero falhas/erros/skips |
| Seleção `-Dit.test=MvpBrowserE2E` com Node 22 e Chromium | 2 aprovados juntos, zero falhas/erros/skips; 2 min 31 s |
| Tipagem/build | Aprovados no estado final com Node 22; `build-final.log` |
| Lint/arquitetura | Aprovados; 399 arquivos produtivos fiscalizados |
| Chromium em modo demonstrativo | 24 combinações: quatro telas × 320/390/768/1024/1280/1440, sem overflow do documento; filtros, teclado/Escape, gesto real, ocultação/recarga/restauração, URL e seletor pesquisável aprovados, sem pageerror |
| Suíte web completa final | 111 arquivos, 577/577 testes aprovados, sem skips; execução isolada em 100,95 s (`web-final.log`) |
| Movimento/tema/contraste finais | Movimento normal e reduzido, tema escuro e foco aprovados no Chromium. A ajuda escura falhou por contraste de 2,25:1; token corrigido e teste aprovado com 8,32:1, acima de 4,5:1 (`contrast-red.log`, `visual.log`, `visual/report.json`) |

As primeiras tentativas Java/navegador dentro do sandbox falharam por anexação Mockito/portas, antes do cenário; reexecuções autorizadas comprovaram os gates reais. A primeira suíte web teve sete falhas por seletores/rótulos conciliados; foram corrigidas preservando os comportamentos. Uma execução concorrente de gates gerou timeouts de 5 s e interferência de foco; não houve aumento de timeout nem redução das assertivas. A reexecução isolada aprovou os 577 testes. Não foi presumida uma falha prévia de produto para justificar regressão. As falhas reproduzíveis de conciliação/contraste foram corrigidas; erros de sandbox e interferência entre gates foram separados dos resultados de negócio.

## Pendências preservadas e limites

A união não encerra E8–E12 da 005: acesso documental ampliado, Home/históricos/indicadores centrais restantes, Radar central, offline além da cópia preparada e homologação operacional continuam no planejamento original. Não há APK nem autenticação produtiva homologada; ADR 005 mantém ator declaratório no MVP. Push/e-mail externo e infraestrutura/deploy/backup produtivos não foram apresentados como entregues. Os testes de ponteiro no Chromium não substituem homologação de dispositivo físico.

## Commits locais

- `10aed9f` — merge da 004: UI compartilhada, Radar, checklist, frota, agenda e configuração.
- `b38d9ac` — consulta e ações integradas de inspeções/NC, ocultação contextual e regressões.
- `4127b87` — E2Es integrados conciliados e roteiro de revisão responsiva/contraste.
- `docs(merge): registrar decisões e aceite da feature 006` — este relatório, especificação/plano/tarefas e documentos conciliados.

Os gates deste relatório referem-se ao conjunto final; não são alegados como execução isolada de cada commit intermediário. `git diff --check` passou. O merge tem os pais `1444b70` e `8952ec7`; a 004 está incorporada ao histórico. O diff Java/pom/migrations é vazio. O lock preexistente da raiz permanece sem rastreamento e idêntico ao original. Não houve push/PR.
