# Preenchimento de checklist

A rota `/checklist` é React; não existe um segundo HTML para manter sincronizado. A revisão por inspeção está em `checklists/execucao` e usa a rota `/inspecoes/:inspecaoId/checklist`.

## Responsabilidades

- `domain/dados.ts`, `categoria.ts` e `contratos.ts`: modelo interno e portas.
- `domain/requisitos.ts`: requisitos da resposta, com políticas explícitas de contexto; `pendencias.ts` traduz os requisitos em mensagens deste fluxo.
- `domain/estado-grupo.ts`: projeção do estado de um grupo.
- `application/consultar-modelos.ts`: consulta de modelos por contrato e acesso aos rascunhos pelas portas.
- `application/responder.ts`: edição com identidade e horário injetados.
- `application/persistir.ts`: operações de persistência do preenchimento.
- `infrastructure/definicoes-http.ts`: DTOs e tradução HTTP de versões e categorias.
- `infrastructure/modelos-exemplo.ts`: modelos demonstrativos.
- `infrastructure/rascunhos-local.ts`: chaves e serialização dos rascunhos por modelo/equipamento.
- `presentation`: página, seleção de equipamento, grupos, respostas, hooks e estilos.

`app/composicao/modelos-checklist.ts`, `execucao-checklist.ts`, `respostas-checklist.ts` e `preenchimento.ts` conectam as implementações. Os serviços globais e `infrastructure/compatibilidade.ts` foram removidos.

## Interface e preservação dos dados

O HTML de entrada é `frontend/index.html`; JSX fica em TSX, regras/portas em TS e estilos em CSS. Os controles de resposta, observação e evidência mantêm o comportamento importado, os rascunhos preservam as chaves existentes e as operações antigas não apresentam sucesso na seleção nova após troca de equipamento/modo.

O domínio distingue evidência local por referência de nome e evidência HTTP por ID, conforme o contexto existente. Arquivos locais demonstrativos não comprovam upload central. O estado salvo usa a versão de revisão quando aplicável; conflito continua exigindo reconciliação.

A ordem dos CSS é intencional e foi verificada no navegador. Não reordene imports de estilos alfabeticamente. O manifesto global está em `src/styles/index.css`; os estilos desta apresentação ficam em `presentation/styles`.

## Verificação

Executar na pasta frontend: `npm run lint`, `npm run typecheck`, `npm run test:run` e `npm run build`. A suíte inclui regras de pendência, rascunho, troca de seleção, execução, upload e conflito de versão. Os resultados e limites da revisão estão em `specs/frontend-refactoring/final-report.md`, na raiz do FLAPA.
