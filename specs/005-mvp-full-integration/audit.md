# Auditoria transversal da codebase

Data: 11/12/2026. Base de origem: branch `feature-003`. Método: inventário de fontes/testes/configuração, leitura da composição inteira do frontend e das rotas, busca de chamadas HTTP, confronto de controllers/DTOs/casos de uso/migrations e revisão das especificações/ADRs. Não é comprovação de execução de todos os fluxos nem leitura humana linha a linha de cada arquivo. Evidências anteriores de refatoração continuam históricas.

## Fontes oficiais consultadas

- `AGENTS.md`, `frontend/AGENTS.md`, `docs/implementation-prompt.md` (RB01–RB10, A01–A05), `docs/architecture.md`, `docs/project-structure.md`.
- ADRs 001–003; `specs/service-orders`, `specs/frontend-integration`, `specs/radar`, `specs/frontend-refactoring/final-report.md`.
- `docs/mvp-consolidation/product-scope-adaptations.md`: distingue decisões do usuário de propostas ainda não homologadas. Não transformar proposta antiga em regra aceita silenciosamente.
- `pom.xml`, `frontend/package.json`, `frontend/vite.config.ts`, `.github/workflows/frontend.yml`, propriedades Spring, migrations V1–V12 e testes Java/TypeScript existentes.

## Achados e impacto

| Área | Evidência de código | Situação e trabalho necessário |
| --- | --- | --- |
| Entrada web | `frontend/src/app/App.tsx`, `app/composicao/sessao.ts` | Sessão seed e guards visuais; criar seleção operacional alinhada ao backend sem autenticação. Não usar credenciais fake como integração. |
| Transporte | `frontend/src/lib/api.ts`, `frontend/vite.config.ts` | Base `/api/v1`, fetch com cookie/CSRF herdados, proxy porta 8000; leitura apenas JSON, sem metadados de página/binários. Alinhar ao Spring e modo MVP. Health chama `health/`, servidor declara `health`. |
| Segurança e ator | `platform/configuration/ApiSecurityConfiguration.java`, `SecurityConfiguration.java`, `access/adapters/out/persistence/JdbcAccessPolicy.java` | API operacional depende de Jwt e subject; `base` nega operações e desativa controllers. Precisam perfil próprio e ator operacional, não só `permitAll`. |
| Catálogos | controllers em `access`, `fleet`, `nonconformities` | Cadastro/consulta existem parcialmente; frontend usa nomes e pessoas de exemplo. Centralizar IDs e seleção encadeada; bootstrap, perfil operacional e administração mínima. |
| Equipamentos | `app/composicao/equipamentos.ts`, `fleet/domain/Equipment.java`, V1/V11 | Frontend local com placa, patrimônio, série e QR; agregado central tem UUID/modelo/frente/frota/ativo/versão. Ampliar persistência/contratos; não descartar campos ao mapear. Reativação e estados operacionais precisam fluxo próprio. |
| Checklist | `app/composicao/modelos-checklist.ts`, `preenchimento/infrastructure/definicoes-http.ts`, `checklists/adapters/in/http` | Lista usa exemplos e definição HTTP antiga. Spring publica em `catalog/checklists` e consulta por equipamento/versão. Uma categoria por modelo; não há contrato equivalente ao CRUD antigo checklist-categorias. Mapear grupos e regras sem inventar rota existente. |
| Ordens/consulta | `app/composicao/inspecoes.ts`, `serviceorders/adapters/in/http/OrderController.java` | Frontend usa repositório de exemplo. Backend tem filtros e paginação em headers, mas DTO não contém `revisao_atual`, código/título/inspetor esperados pela UI. Criar projeção apropriada, sem N+1 e sem perder filtros de Jônathas. |
| Estados | `serviceorders/domain/ServiceOrder.java`, V1 | Ordem tem apenas OPEN/CANCELLED. Selagem pertence à revisão; não supor que ela já implementa início/conclusão do produto. Especificar transições e relógio antes de adaptar labels. |
| Execução HTTP | `checklists/execucao/infrastructure/execucao-http.ts` | Chama `inspecoes`, `revisoes-inspecao`, respostas PUT e snake_case. Spring usa `service-orders`, POST answers, expectedVersion, responses. HTTP atual não integra com Spring apesar de testes locais. |
| Fotos | `EvidenceController.java`, `execucao-http.ts` | Central: alvo item, multipart id/expectedVersion/file e retorno RevisionDetails. Cliente: alvo resposta e arquivo/versao_base, retorno de evidência. Reescrever adaptador, reconciliar versão e bytes. Remoção em rascunho precisa contrato explícito. |
| Campo | `app/composicao/campo.ts`, `inspecoes/campo/application/estado.ts` | Equipamentos/grupos/estado de exemplos e persistência local. Confirmação de tela não conclui no servidor. Unificar execução usando revisão real, inclusive dados de operador/local/medição. |
| Agenda | `app/composicao/agenda.ts`, `scheduling/adapters/in/http/ScheduleController.java` | Frontend mistura exemplos, localStorage e mantenedores fixos. API reserva/lista/atende/cancela; falta reprogramação e fluxo de solicitação de cancelamento. Vínculo por programação, nunca equipamento+dia. |
| Planejamento | `manutencao/planejamento`, `app/composicao/agenda.ts` | Ordens locais de manutenção não equivalem automaticamente a inspeções do backend. Classificar rotina/ocorrência e vincular NC; não criar um segundo conceito de OS por conveniência. |
| NC | `app/composicao/ocorrencias.ts`, `gestao-inspecoes.ts`, `TreatmentController.java` | Tratamento local com autor fixo; backend já lista, retorna ciclo e verifica outro executor. Conectar e preencher lacunas de ações/evidências/histórico e resolução por reinspeção vinculada. Não repetir trabalho pronto de cycleId/listagem. |
| Liberação | produto em `docs/mvp-consolidation` e ausência de controller correspondente no inventário HTTP | Modelar comando/histórico e reflexo na interface/PDF. Não confundir com resolver NC ou selar revisão. |
| PDF | `documents/adapters/in/http/ReportController.java`, `CompletionController.java` | Geração/download e confirmação centrais existem; falta jornada de UI e adequação empresarial dos dados do MVP. Confirmação não equivale a certificado. |
| Indicadores | `app/composicao/home.ts`, `indicadores.ts`, controllers `analytics` | Home, conclusões e panorama são projeções de fontes locais; mapear populações para servidor e completar consultas faltantes. Não extrapolar dashboard existente como cobertura de toda tela. |
| Radar | `app/composicao/indicadores.ts`, `RadarController.java`, ADR 003 | Fonte de confiabilidade é exemplo. API usa totais mensais declarados imutáveis; faltam entrada real/consulta na UI e detalhamento. Não prometer cálculo automático por eventos de inspeção. |
| Notificações | `NotificationController.java`, `notifications` e `application.properties` | API e pipeline existem; configuração padrão desabilitada. Não há composição web da caixa real; preferências não entregam resumo/push por si. Habilitar e validar Kafka e destinatários. |
| Offline | `synchronization`, `inspecoes/campo/infrastructure/repositorio-local.ts`, rascunhos de checklist | Backend tem dispositivos/operações/recibos; frontend não tem preparação/fila durável/imagens/ACK/conflitos completos. Mapear codec existente; capacidades não suportadas exigem evolução com testes. |
| Operação/CI | `.github/workflows/frontend.yml`, pom, propriedades | CI web isolado não prova integração. Não foi encontrado compose na raiz nesta auditoria. Criar ambiente integrado, bootstrap idempotente, build/deploy e E2E reais. |

## Testes que devem ser reaproveitados

`ServiceOrderApiIT` já cobre filtros/paginação, erros por campo, NC/ciclo/verificador, radar, replay de operações, concorrência e indisponibilidade do broker. `PostgresMigrationIT` cobre invariantes SQL. `ArchitectureTest` cobre fronteiras. `HealthHttpTest`, `OpenApiHttpTest` e `OpenApiDisabledHttpTest` cobrem contratos de infraestrutura. As suítes frontend caracterizam regras e UI; não substituem tráfego real com Spring/PostgreSQL.

Nenhuma suíte de runtime foi reexecutada para escrever esta especificação. A execução anterior de 308 testes frontend é evidência da feature de refatoração, não aceite da integração.

## Riscos que orientam a execução

1. Trocar interfaces síncronas locais por promessas exige modificar aplicação, hooks e estados de tela, não só o repositório.
2. Listas parciais produzem indicadores falsos se o cliente agregar apenas a primeira página. Agregações devem ser centrais ou explicitamente completas.
3. Fotos e respostas são requisições distintas; erro parcial precisa reconciliação pelo ID e versão real.
4. Concluir inspeção, selar, confirmar e atender agenda precisam fronteira transacional/idempotente definida. Evitar ordem concluída com etapas obrigatórias faltantes.
5. Dados locais existentes não têm sempre UUID/referências válidas. Exportar antes de migrar; não enviar exemplos automaticamente ao banco.
6. Sem autenticação, o ator é declarado. Preservar consistência sem afirmar proteção de dados por perfil.
7. O contexto de produto expandiu desde o superprompt. Regras ainda propostas (por exemplo NA, retomada de falha e política de bloqueio) devem ser consolidadas por teste/decisão, sem mudar o contrato aceito do radar silenciosamente.
