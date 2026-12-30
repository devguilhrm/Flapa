# Progresso e checkpoint — refinamentos do frontend FLAPA

Atualizado em: **30/12/2026**.

**Estado: tarefa pausada por solicitação do usuário.** Este checkpoint preserva tanto
correções anteriormente validadas quanto a implementação atual, ainda incompleta.
O commit de pausa é um checkpoint de trabalho, não uma entrega homologada.

Este arquivo foi criado no caminho solicitado, `specs/006-merge-fearures/frontend-refiner/`.
As especificações já existentes da feature continuam em `specs/006-merge-features/`,
com a grafia `features`. Não renomear ou unificar esses diretórios automaticamente.

## Objetivo e decisões do usuário

1. Executar o frontend com dados demonstrativos, sem backend nem PostgreSQL.
2. Permitir cadastrar/preencher uma inspeção de campo e encontrá-la na consulta administrativa.
3. Após confirmar, permitir iniciar outra inspeção sem esperar recebimento pelo administrador.
4. Preservar inspeções anteriores e permitir ao técnico consultar seu histórico.
5. Permitir visualizar e remover foto/vídeo selecionado por engano, respeitando limites.
6. Manter o demonstrativo alinhado ao comportamento e aos contratos da entrega integrada.
7. **Decisão explícita posterior:** incluir vídeos também no backend, com contrato e testes
   próprios. Não limitar a solução a vídeos fictícios no frontend.
8. Pausar a implementação, documentar o ponto de retomada e fazer commit local, **sem push**.

O fluxo discutido é o modo `demo`. Seu armazenamento local não comprova recebimento,
validação, sincronização, geração de documento ou autorização central.

## Evolução 1 — execução e caminhos da interface

- Conferidos scripts do Vite e `VITE_DATA_MODE`.
- Comando informado, a partir de `frontend/`: `VITE_DATA_MODE=demo npm run dev`.
- Dependências podem ser instaladas com `npm ci`; o alvo declarado do projeto é Node 22.
- A rota de campo é `/inspecao-campo`.
- No perfil técnico, o menu oferece **Operação → Inspeção de campo**.
- No administrador, o menu oferece **Gestão → Ordens de serviço**, mas não oferece
  a entrada de campo, embora a rota permita esse perfil. Não foi alterada essa navegação.
- Constatado que `/inspecoes` renderiza páginas diferentes por perfil: consulta administrativa
  para administrador e programação pessoal para técnico.

## Evolução 2 — inspeção de campo na consulta administrativa

Problema reproduzido: o preenchimento era salvo em armazenamento local, mas a consulta
administrativa lia outra fonte demonstrativa. Navegar para `/inspecoes` não cadastrava
o preenchimento nessa consulta.

Alterações implementadas:

- Projeção do estado de campo em `registros/application/consultar-campo.ts`.
- Composição dessa leitura em `app/composicao/gestao-inspecoes.ts` e inclusão na consulta.
- Preservação do equipamento e da frente do preenchimento demonstrativo.
- Identificação explícita de registro demonstrativo local, sem recebimento pelo servidor.
- Preenchimento salvo em andamento aparece como **Em andamento**; confirmação local
  aparece na consulta como **Aguardando validação**.
- Link para reabrir o registro de campo.
- Seleção e preparação não aparecem como inspeção iniciada na consulta administrativa.
- Registro do instante de início ao iniciar o checklist.

Evidências observadas nessa etapa:

- Duas regressões falharam por registro ausente antes da correção.
- Quatro testes da consulta de campo passaram depois da correção.
- Suíte completa: **582 testes aprovados em 112 arquivos**, sem pulados.
- Build, tipos, formatação e arquitetura passaram.

## Evolução 3 — Nova inspeção e preservação do histórico

Problema: após confirmar, a tela permanecia na conclusão, sem ação para começar outra.
Não existe regra que exija aguardar o administrador para iniciar uma inspeção distinta.

Alterações implementadas e validadas antes da etapa atual:

- Ação principal **Nova inspeção** na conclusão.
- Nova seleção com UUID/código próprios, respostas e ocorrências vazias, sem reaproveitar
  horímetro ou confirmação da inspeção anterior.
- Acervo com inspeção atual e confirmações anteriores na chave contextual
  `flapa-inspecao-campo-demo-v1`.
- Leitura compatível com o formato antigo, que guardava apenas um preenchimento.
- Arquivamento da confirmação e início da nova seleção em uma única escrita local.
- Falha na escrita mantém a conclusão anterior e mostra erro.
- Gravação de aba antiga com identidade diferente da inspeção atual é rejeitada.
- Consulta administrativa lista as confirmações anteriores sem duplicar registros.
- Consulta por `inspecaoId` abre o comprovante/resumo correto; histórico não sobrescreve
  a inspeção atual.
- Visão geral passa a ler o acervo, preservando confirmações e contagens de envio pendente
  ao começar outra inspeção.
- Documentação atualizada em README, especificação, plano e tarefas da feature.

Evidências observadas nessa etapa:

- Duas regressões reproduziram a ausência do botão antes da implementação.
- **49 testes afetados em 10 arquivos aprovados**.
- Suíte completa: **588 testes aprovados em 113 arquivos**, sem pulados, em 144,57 s.
- `npm run build` passou, incluindo `typecheck`.
- `npm run lint` passou; arquitetura fiscalizou **400 arquivos**.
- Não houve homologação visual: o host de acesso ao navegador estava indisponível e
  não foi encontrado Chrome/Chromium local para automação.

Esses resultados são anteriores às mudanças de histórico pessoal e anexos abaixo.
**Não representam aprovação da árvore atual inteira.**

## Evolução 4 — histórico pessoal do técnico, em andamento

Constatação: a página do técnico mostrava agenda e tarefas, não seu histórico de inspeções.
Essa ausência não é uma regra que reserve o histórico ao administrador.

Código já escrito, ainda sem validação final conjunta:

- `campo/application/consultar-historico.ts`: consulta de confirmações e política de autoria.
- Identidade demonstrativa opcional nos novos preenchimentos; registros antigos sem autoria
  continuam identificados como legados.
- Composição de consulta pessoal e consulta por ID em `app/composicao/campo.ts`.
- `HistoricoInspecoesCampo.tsx` e CSS próprio, incluídos na página do técnico no modo demo.
- Entradas para acessar o histórico na tela de campo.
- Nome do responsável na projeção administrativa passa a usar a autoria quando disponível.

Validação parcial observada:

- Teste de histórico pessoal reproduziu ausência da seção antes da alteração.
- Na última execução direcionada, os **3 testes de `InspecoesTecnicoPagina.test.tsx` passaram**.
- Essa execução não aprovou a suíte de anexos, que parou em erro de carregamento de fixture.

Alinhamento integrado identificado, ainda pendente de implementação na interface:

- O backend já restringe `OrderService.search` ao responsável/autor quando o ator não é gestor.
- `OrderService.get` também exige frente e propriedade.
- O histórico central pode usar a consulta existente de ordens, com paginação e filtro de
  situação, sem buscar dados de outros técnicos para depois filtrá-los no navegador.
- O widget escrito até aqui continua sendo demonstrativo; falta apresentar o histórico
  central correspondente na página técnica do modo API.

## Evolução 5 — visualização e remoção de anexos, em andamento

Constatações:

- O campo demo guardava apenas nomes de arquivos, sem bytes, prévia ou validação de tamanho.
- O fluxo integrado já possui prévia de imagem e retirada com motivo, versão e auditoria.
- A API vigente aceita PNG/JPEG, até **10 MiB = 10.485.760 bytes** e 25 megapixels.
- Retirada central preserva os bytes/histórico; não é exclusão física do arquivo confirmado.
- A seleção ampla de vídeo do demo não correspondia ao contrato real.

Código já escrito, ainda incompleto:

- `domain/anexos.ts`: referências de arquivos e compatibilidade com nomes legados.
- `application/editar-anexos.ts`: inclusão, consulta, salvamento e descarte de anexos locais.
- `infrastructure/arquivos-indexeddb.ts`: persistência local dos bytes, com conclusão por
  commit da transação e chaves contextualizadas.
- `infrastructure/arquivos-navegador.ts`: leitura de arquivos e URLs temporárias de prévia.
- `AnexosCampo.tsx` e CSS: prévia de imagem/vídeo, controles de vídeo, download e remoção.
- Edição de ocorrência adaptada para anexos com identidade; compatibilidade com nomes antigos.
- Resumo confirmado adaptado para visualizar anexos sem ação de remoção.
- Seleção ocupada bloqueia ações concorrentes; voltar pela seta também passa pelo descarte.
- Adicionada dependência **de teste** `fake-indexeddb@6.2.9` em `frontend/package.json` e
  `frontend/package-lock.json`, para testar persistência sem navegador real.

Pendências importantes de alinhamento, não esconder na retomada:

- O validador local ainda permite mais tipos MIME que a seleção visível; unificar regras.
- A remoção local escrita até aqui não exige motivo e pode apagar bytes já vinculados.
  Isso **ainda diverge da retirada auditada da API**. Separar descarte de seleção não salva
  da retirada de evidência já persistida, preservando histórico/bytes conforme o contrato.
- Reaproveitar apresentação e validações entre o fluxo local e o integrado onde houver
  responsabilidade comum; não considerar os dois alinhados somente por aparência.
- Rever os textos, incluindo nomes estáticos de responsável que ainda existem na apresentação.
- Completar testes de limites, tipos, persistência após recarga, arquivos de mesmo nome,
  cancelamento da edição, falha de armazenamento, leitura de confirmado e liberação de URLs.
- Formatar e executar tipos, arquitetura, testes afetados, suíte completa e build novamente.

Validação observada:

- Testes iniciais reproduziram falta de prévia/remoção e falta de limite de tamanho.
- Criados testes de foto/vídeo, persistência, cancelamento e nomes repetidos.
- A última tentativa de executá-los falhou antes dos cenários por `The URL must be of scheme file`
  no carregamento das fixtures em `frontend/src/test/inspection-media.ts`.
- O helper foi corrigido para ler as fixtures por caminho relativo ao diretório `frontend/`.
  **Ainda não houve reexecução depois dessa correção.**

## Evolução 6 — vídeos no backend: decisão aceita e teste vermelho

O usuário escolheu explicitamente incluir vídeos no backend com contrato e testes próprios.
A restrição anterior de implementar vídeo apenas no demo foi superada por essa decisão.

Ponto exato em que a implementação foi pausada:

1. Foi comunicado um recorte inicial de **MP4/H.264**, além de PNG/JPEG, para alinhar os modos.
2. Foram geradas fixtures sintéticas, sem áudio, com FFmpeg:
   - `src/test/resources/media/inspection-h264.mp4`;
   - `src/test/resources/media/inspection.png`.
3. Foi adicionado a `ServiceOrderApiIT` o teste
   `uploadsDownloadsAndRemovesMp4WithReplayAuthorizationAndPreservedBytes`.
4. O teste prepara uma revisão real, tenta enviar MP4 com MIME declarado incorreto, prevê
   replay, download autorizado, isolamento de frente, rejeição de truncamento e retirada
   idempotente preservando os bytes.
5. A execução chegou ao cenário de negócio e **falhou no primeiro upload**:
   esperado **200**, recebido **422**. Isso confirma a ausência de suporte no backend atual.
6. Os passos posteriores de replay, download e retirada desse teste **ainda não executaram**.
7. **Nenhum suporte de produção a vídeo foi implementado no backend até a pausa.**
   `EvidenceService`, `EvidenceController` e `ImageVerification` ainda mantêm o contrato anterior.

Comando utilizado:

```bash
./mvnw '-Dit.test=ServiceOrderApiIT#uploadsDownloadsAndRemovesMp4WithReplayAuthorizationAndPreservedBytes' '-Dtest=EvidenceServiceTest' verify
```

Resultado observado: **2 testes unitários aprovados**; **1 integração com falha de asserção**,
zero erros de execução e zero testes pulados. O ambiente com PostgreSQL/Kafka embutidos iniciou.
A primeira tentativa havia parado por bloqueio de escrita de locks no cache Maven; a execução
com permissão de ambiente resolveu esse impedimento e reproduziu a falha de negócio.

## Checkpoint para retomada

Não retomar automaticamente; aguardar instrução do usuário.

Ao retomar:

1. Ler este arquivo, `AGENTS.md`, `frontend/AGENTS.md`, a especificação, o plano, as tarefas
   e os ADRs aplicáveis. Conferir `git status` e preservar alterações posteriores do usuário.
2. Atualizar o contrato/especificação e registrar a decisão duradoura de vídeo. Existe texto
   na especificação dizendo que vídeo não entra na API; essa frase foi superada pela decisão
   posterior e precisa ser conciliada, sem anunciar que o backend já foi implementado.
3. Implementar validação de vídeo por conteúdo no backend, sem confiar em extensão ou MIME
   recebido. Manter limite, identidade, hashes, autorização, versionamento, replay, imutabilidade
   da revisão confirmada e retirada auditada. Atualizar OpenAPI e documentação de execução.
4. FFmpeg/ffprobe estão disponíveis neste ambiente, mas **não foi introduzida dependência de
   runtime nem implementado adaptador de validação**. Avaliar e registrar essa composição
   antes de depender das ferramentas no servidor implantado.
5. Alinhar o frontend integrado: `FormularioChecklist`, `evidencias-http`,
   `continuidade-http`, `continuar.ts`, `continuidade-arquivos.ts`, tipos da evidência e
   visualizador ainda assumem PNG/JPEG em diversos pontos. Incluir vídeo também nos caminhos
   preparados/offline, sem perder UUIDs, bytes, operações ou ACK.
6. Alinhar o demo às mesmas regras de tipo/tamanho e à distinção entre descartar arquivo
   recém-selecionado e retirar evidência já persistida com motivo/auditoria.
7. Completar o histórico central do técnico usando a consulta autorizada existente; manter
   claro o estado local no modo demo e o estado confirmado pelo servidor no modo integrado.
8. Reexecutar os testes direcionados, confirmar o verde do teste HTTP de vídeo, completar
   as negativas e então executar verificações completas apropriadas. Registrar resultados
   efetivamente observados; os 588 testes anteriores não validam a implementação atual.
9. Conferir a interface no navegador quando disponível. Não substituir isso por uma alegação
   de homologação visual baseada em jsdom/build.

## Ambiente e preservação do trabalho do usuário

- Java observado: Temurin **25.0.5.1**; Maven Wrapper **3.10.2**.
- Node observado: **20.18.1**; alvo do projeto continua **22**, ainda sem revalidação nessa versão.
- O navegador estava indisponível na última tentativa de conferência visual.
- A instalação inicial da dependência de teste falhou por DNS/rede restrita; a tentativa
  autorizada pelo ambiente instalou `fake-indexeddb` e atualizou somente o lock do frontend.
- Não realizar atualizações gerais de dependências nem correções automáticas de audit nesta retomada.
- Alterações preexistentes do usuário, preservadas e excluídas do commit de checkpoint:
  - `specs/006-merge-features/frontend-refiner/frontend-corrections.md`;
  - `package-lock.json` na raiz do repositório.
- O commit solicitado é local e inclui trabalho em andamento, fixtures e teste de integração
  vermelho documentado. **Não fazer push.**
