# ADR 008 — Continuidade da execução preparada no navegador

Data: 18/12/2026. Estado: aceita para a antecipação da UI027 na E5, conforme decisão de escopo de 17/12.

## Contexto

Uma revisão operacional já existente precisa sobreviver à falta de rede e ao reinício do navegador, preservando seus UUIDs, fotos, respostas, preparação e recibos. O adaptador demonstrativo não representa essa execução. O servidor já oferece `SAVE_ANSWERS` e comandos idempotentes de preparação e multipart.

## Decisão

Usar IndexedDB nativo por meio de `RepositorioContinuidade`. O caso de uso `continuar.ts` coordena a cópia existente, os comandos, o envio ordenado e a resolução explícita. Uma transação local grava snapshot, bytes e operação; a versão da edição impede sobrescrita por outra conexão. Web Locks coordena envio, preparação e descarte entre abas. A versão 3 acrescenta identidades de dispositivo por ator/frente e mantém as execuções anteriores, sem trocar UUIDs já enfileirados.

O transporte reaproveita os contratos centrais. `SENDING` conserva conteúdo e identidade para replay; somente recibo persistido torna a operação `ACKNOWLEDGED`. Conflito e rejeição exigem decisão. Exportação versionada inclui arquivos base64, operações e recibos, além das respostas da tela ainda não persistidas quando divergirem do snapshot.

O shell público é gerado pelo build Vite e preparado por service worker explícito. Cache Storage contém apenas arquivos públicos; dados de API permanecem no fluxo autorizado e no snapshot segregado. O contexto selecionado pode ser restaurado sem rede apenas depois de preparação explícita. Recusa de autorização online não habilita fallback; todo envio volta a validar acesso no backend. Sair retira a restauração local.

## Alternativas

- `localStorage` para a fila: rejeitado por não oferecer a transação necessária entre edição, arquivos e operações e por exigir serialização síncrona de blobs. Ele conserva a identificação do contexto preparado e o único comando pequeno da abertura online ainda sem ACK, sem snapshots ou arquivos.
- Cachear respostas HTTP: rejeitado porque não representa comandos, dependências e recibos e poderia misturar contextos.
- Acrescentar bibliotecas de persistência/PWA: dispensado nesta fatia; as APIs nativas atendem aos consumidores existentes sem uma nova dependência.
- Criar endpoints próprios de execução offline: dispensado; os comandos atuais preservam o protocolo e os casos de uso centrais.

## Impacto e limites

Exige origem segura e suporte a IndexedDB, service worker e Web Locks para preparar a cópia. Falha de armazenamento não confirma salvamento. Falha posterior à gravação da cópia exige recarregar a origem efetiva na apresentação para evitar anúncio indevido de gravação central. Descarte consulta o servidor e confere novamente a versão local antes de arquivar.

Esta decisão não cria uma aplicação Android, não abre OS/revisão sem rede e não sela/confirma/emite PDF offline. Esses aceites e a homologação ampla de atualização/limpeza de cache permanecem na E11. Não houve alteração do schema PostgreSQL nesta antecipação. Contrato operacional em [guia offline](../offline-guide.md) e evidências em [progresso da E5](../../specs/005-mvp-full-integration/progress.md).

A abertura avulsa online preserva o comando antes da requisição, por ator/frente, e o restaura após recarga. Outra identidade/corpo não substitui uma abertura incerta. Falta de armazenamento impede o envio. Recusa terminal permite correção explícita; resposta de contexto anterior não limpa a reserva corrente. Essa persistência de intenção não oferece criação offline; o endpoint central continua responsável pela abertura atômica e pelo recibo idempotente.
