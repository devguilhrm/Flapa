# Encerramento da refatoração — 11/12/2026

## Resultado

O frontend está organizado no repositório FLAPA, branch `feature-003`, com contratos públicos entre capacidades, aplicação e domínio separados de adaptadores, composição por fluxo e apresentação nos módulos proprietários. Os diretórios globais legados foram retirados do caminho produtivo. A refatoração foi concluída dentro do escopo definido em `spec.md`; isso não representa entrega de autenticação real, integração central de todas as telas, PDF ou offline durável.

O commit `447d880` preservou o trabalho parcial de ontem, conforme pedido do usuário. Os commits de encerramento seguem a implementação e a validação finais. Não houve push.

## Evidências finais

| Verificação | Resultado observado |
| --- | --- |
| Instalação limpa | `npm ci --no-audit --no-fund` com Node 22.16.0 concluído. |
| Tipagem e build | `npm run build` aprovado, incluindo `tsc --noEmit` e Vite. |
| Formatação e arquitetura | `npm run lint` aprovado; 251 arquivos produtivos fiscalizados. |
| Suíte final | 308 testes aprovados em 55 arquivos, sob Node 22.16.0. |
| Cobertura | Instrumentação V8 executada na versão Node do CI; 86,24% de linhas no estado anterior aos quatro últimos testes. Esse percentual não é um aceite por si só nem uma medição atualizada dos testes adicionados depois. |
| Recursos dos testes | Limite de dois workers mantido no config para tornar a instrumentação e os testes DOM reproduzíveis. A primeira execução concorrente teve timeouts; a execução estabilizada passou. |
| Contratos | 27 chaves/rotas declaradas comparadas por AST antes/depois, sem ausências ou adições. Ver `contracts.md`. Payloads de rascunho, versões e UUIDs mantidos nos adaptadores e nos testes dos fluxos. |
| Código alcançável | Grafo de imports/exports e imports dinâmicos a partir de `main.tsx`, incluindo contratos de tipos: nenhum módulo produtivo órfão identificado. TypeScript também fiscaliza declarações locais sem uso. |
| Capturas | 54 combinações: nove telas, três larguras, dois temas, perfis de administrador/técnico, relógio fixo e fontes carregadas. Sem erro JavaScript. |
| Comparação com a referência | 50 capturas idênticas pixel a pixel. Quatro capturas de celular mudaram pelas correções de transbordamento. `visual-report.json` registra as dimensões e diferenças. |
| Última extração de CSS | Outras 54 capturas comparadas com o estado visual validado: todas idênticas, sem transbordamento. |
| Interações de navegador | Recuperação de erro de leitura da home; equipamento vazio; filtros com Escape e retorno de foco; radar/Pareto por equipamento e teclado; QR com Escape; etapas e confirmação de campo recuperada após recarga. |
| Gesto | Swipe testado com toque nativo emulado pelo Chrome DevTools Protocol: ação revelada, sem executar exclusão. Isso não é teste em aparelho físico. |

Capturas, diferenças e logs locais estão em `target/frontend-qa` e `target/rf-*`, fora do código versionado. As verificações de navegador usaram Chrome headless e não chamaram serviços de produção. O workflow remoto ainda não foi executado; o resultado observado é local.

## Revisões e decisões por conjunto de tarefas

| Tarefas | Decisão e evidência |
| --- | --- |
| RF01–RF04 | Inventário de consumidores, destinos e contratos em `inventory.md` e `contracts.md`. Referência inicial de 280 testes; regressões reproduzidas antes de corrigir consistência de NC, concorrência de leituras, recorte do Pareto e identidade de resposta no upload. Caracterizações existentes dos fluxos preservadas. |
| RF05–RF07 | Vocabulário português conservado no frontend, camadas com nomes técnicos em inglês. Removidos cabeçalhos decorativos, duplicidades de tipos, controller HTML e componentes sem consumidor. Normalizado espaçamento interno de listas por AST, sem reordenar CSS. Revisão final sem módulos produtivos órfãos. |
| RF08–RF10 | Política arquitetural cobre núcleo, apresentação, contratos entre capacidades, imports dinâmicos e ciclos de execução. Uma entrada pública de domínio também é fiscalizada como domínio, evitando esconder um adaptador por reexport. Testes positivos/negativos da política e gates em Node 22 aprovados. Cobertura deixou de apontar para pastas removidas. |
| RF11–RF16 | Tipos com proprietário em domínio; DTOs HTTP nos adaptadores. APIs públicas com consumidores reais, sem copiar entidades ou criar interface para cada função. Composição dividida por fluxo, política de agenda fora da montagem e exemplos separados dos contratos. |
| RF17–RF24 | Consulta, definição HTTP, rascunho local e execução segregados. Concorrência local preserva comparação de versão, sem alegar atomicidade entre abas. Requisitos centrais têm políticas explícitas de contexto. Upload usa o mesmo ID no lote e no arquivo e devolve esse ID à apresentação sem mutar o comando enviado. Pontes e serviços antigos removidos. |
| RF25–RF35 | Repositório demonstrativo de inspeções explícito. Busca, frente, situação, período, criticidade e contagens fora do hook. Tratamento de NC e construção de histórico em domínio/aplicação com relógio/ator injetados. Gravação falha não anuncia sucesso nem registra resolução inexistente. Referências e mocks antigos atualizados. |
| RF36–RF39 | Home consome `FonteHome`; apresentação migrou para o proprietário, sem `homeDados.ts`. Testes com fonte fake demonstram população vazia e deduplicação por identidade. Consulta de histórico usa coleções novas; registro de observações é operação separada. Enriquecimento de snapshots não é realizado para forçar uma contagem de gráfico. |
| RF40–RF43 | Fórmulas e fontes revisadas em `metrics-audit.md`. Pareto, tabela, resumo e confiabilidade recebem o recorte de equipamento. A seleção de grupo é estado de interação; séries e tabelas são projeções, sem segunda população gravada. Exemplos continuam identificados e links usam os IDs/parâmetros existentes. |
| RF44–RF49 | Política de conflito extraída com testes de sobreposição, responsável e contiguidade. Edição e desfazer mantêm identidade e validação na aplicação. `SwipeRow` e `GlideSelect` foram mantidos coesos: implementam gesto/seleção com callbacks, sem negócio ou I/O, e conservam a licença original. Não foram fragmentados por tamanho. Campo recebe definição e estado inicial por injeção; persistência e confirmação verificadas após recarga. |
| RF50–RF55 | Ponte global de equipamento removida. Cadastro mantém domínio/aplicação para validação e consultas; hook guarda interação. Erros de transporte tipados e conflitos identificados sem coerção insegura. Operações assíncronas invalidam resultados de telas anteriores, preservando o trabalho persistente em andamento. Tema usa adaptador de preferência. UI compartilhada não importa infraestrutura privada. |
| RF56–RF58 | Estilos específicos com proprietário em `integracao-global.css` e `integracao-cascata.css`; mapa em `css-owners.json`. Calendário e selos são compartilhados por responsabilidade. O manifesto preserva a cascata. Regras globais restantes são tokens, reset, mecanismos visuais comuns e integração contextual entre componentes compartilhados; não dependem de carregar outra rota. Declarações de tema claro/escuro foram mantidas quando representam sobrescritas intencionais, evitando unificar cores apenas por igualdade de valor. |
| RF59–RF60 | Controles continuam nativos onde apropriado. IDs, labels, regiões, abas, modais e foco cobertos pela suíte e interações reais de navegador. Capturas com movimento reduzido, claro/escuro e três larguras; fontes carregadas antes da comparação. Não há alegação de auditoria WCAG completa ou teste físico em tablet/APK. |
| RF61–RF65 | Grafo final, contratos, tipagem, lint, suíte, build, guias e links locais revisados. Preservadas as funcionalidades de equipamento/checklist incorporadas por Gleidson e as abas, filtros e períodos de Jônathas. A identidade entre 50 capturas e a referência fornece evidência adicional; as quatro diferenças são correções responsivas descritas. |
| RF66 | Commits preparados somente depois dos gates de encerramento. Mensagens com Contexto, Alterações e Validação. Sem dependências instaladas, capturas, logs ou backend Java no diff da entrega. |

## Limites e comportamentos preservados conscientemente

- O estado demonstrativo de campo e as leituras locais não implementam o protocolo offline durável previsto para o produto.
- O preenchimento e a edição legada têm diferenças históricas na apresentação da justificativa de N/A e no reconhecimento da referência de evidência; foram tornadas políticas explícitas, sem redefinir regra de negócio durante a refatoração.
- Chamadas HTTP conservam os endpoints atuais e o proxy configurado. A compatibilidade de erros com o contrato do backend não comprova integração de todos os endpoints.
- Uma operação de upload pode falhar depois de salvar respostas no servidor. A interface apresenta a falha e o controle de versão continua exigindo reconciliação; não foi inventada uma transação entre essas requisições.
- Estado de tema pode continuar apenas em memória se o navegador bloquear seu armazenamento. Essa preferência visual não tem a garantia operacional de uma inspeção.
- Fontes locais de indicadores mantêm suas fórmulas e população demonstrativa. Autorizações e dados centrais continuam sendo responsabilidade do backend.
