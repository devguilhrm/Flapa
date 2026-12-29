# Feature 006 — união dos refinamentos e da integração

Branch de destino: `feature-006-merge-features`. Origem visual: `feature-004` (`8952ec7`). Base operacional: `1444b70` da 005, E1–E7 concluídas. Sem push ou PR.

## Aceites

- O botão Ver inspeções da Visão geral seleciona a aba Inspeções e posiciona a consulta em seus registros, abaixo da agenda da equipe, nos modos demonstrativo e integrado.

- Layout, temas, animações, seletores, detalhes e gestos da 004 coexistem com as rotas, permissões, consultas e comandos da 005.
- Modos demonstrativo e integrado permanecem explícitos; erros HTTP/rede não carregam exemplos como substituição. Radar continua demonstrativo até integração própria.
- Inspeções, NC e ocorrências conservam filtros centrais na URL, carregamento, erro, retry, navegação por UUID e atualização depois de escrita. Gestos usam as situações válidas do modo atual.
- Ocultar um registro altera somente a consulta da pessoa na sessão da aba. Não envia DELETE, não cancela OS, não remove NC/arquivos, não altera totais centrais. Permite desfazer; troca de ator/frente/modo e logout não propagam a ocultação. Armazenamento indisponível gera erro visível.
- No checklist integrado, limpar a condição conserva observação, IDs/bytes de evidência e operações pendentes. Retirada de evidência continua explícita, versionada e auditada pela 005. No demonstrativo, limpar resposta descarta o texto e o nome de arquivo fictício, sem simular retirada central. Repetir uma opção permite desmarcar, sem apagar dados associados.
- Salvamento explícito, autosalvamento configurável, cópia preparada, fila, conflitos e recuperação de ACK da 005 continuam disponíveis.
- Vite mantém proxy configurável, Host, shell offline, Node 22 e testes existentes; setup de testes resolvido pela localização do config.
- Validar testes web completos, tipos/build, arquitetura, integrações e navegador responsivo/teclado/filtros/gestos. Não declarar execução pulada como aprovação.

## Limites preservados

ADR 005 mantém seleção declaratória de ator no MVP e perfil JWT separado; não há homologação de OIDC produtivo. E8–E12 da 005 não são concluídas pela união visual. Não há APK nesta entrega. Não criar endpoints ou migrations para acomodar dados demonstrativos.
