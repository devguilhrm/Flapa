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

## Regressão — inspeção de campo na consulta demonstrativa

- Em `VITE_DATA_MODE=demo`, o preenchimento de campo salvo a partir da etapa de checklist aparece em **Ordens de serviço → Inspeções** do administrador, no mesmo navegador/origem. Seleção e preparação não criam registros na consulta.
- **Salvar e sair** mostra o registro em andamento. A confirmação mostra **Aguardando validação**, com identificação de registro demonstrativo local, sem simular recebimento, validação ou sincronização central.
- A consulta lê o preenchimento persistido, inclusive conclusões anteriores à correção. Reabrir a consulta, recarregar ou trocar entre perfis demo não duplica nem perde o registro. O card conserva equipamento/frente e permite reabrir o preenchimento.
- Após confirmar, **Nova inspeção** preserva a anterior e inicia outra seleção, com identidade própria, respostas/ocorrências vazias e sem reaproveitar confirmação ou horímetro. Não depende de recebimento ou validação pelo administrador.
- Cada contexto local mantém uma inspeção atual e um histórico de confirmações. Atual e histórico são gravados atomicamente na mesma chave; falha ao iniciar outra conserva a conclusão anterior e mostra erro. Conclusões do formato legado continuam recuperáveis.
- A consulta administrativa preserva todas as inspeções, sem duplicar ao recarregar. Abrir uma confirmação histórica mostra seu próprio comprovante/resumo em leitura, sem sobrescrever a inspeção atual. A Visão geral conserva as confirmações ao começar outra inspeção.
- Os dados demonstrativos não são compartilhados entre navegadores/dispositivos. O modo API não consulta esse histórico local.

## Histórico do técnico e anexos de campo demonstrativos

- O técnico acessa **Inspeções → Histórico de inspeções** e reabre suas confirmações atuais/anteriores, mesmo depois de iniciar outra inspeção. Não é necessário aceite do administrador. O histórico local distingue confirmação no dispositivo de recebimento central; registros legados sem autoria ficam identificados.
- Novos preenchimentos registram a identidade demo que os criou. A consulta pessoal filtra por essa identidade e pelo contexto local; a consulta administrativa permanece disponível. O modo API não substitui consultas centrais por esse histórico.
- Foto/vídeo selecionado mostra nome, tamanho, ação Visualizar e ação Remover na edição da ocorrência. Imagem abre prévia; vídeo oferece controles. Arquivos distintos com o mesmo nome conservam identidades independentes.
- Aplicar limite de 10 MiB (10.485.760 bytes) por arquivo, incluindo vídeo, rejeitando arquivos vazios, tipos não suportados e lote inválido antes de gravar. O limite já existe na integração de fotos; o campo demo antes guardava somente nomes, sem validação. Esta mudança não adiciona vídeo à API central, que continua aceitando PNG/JPEG.
- Bytes ficam no IndexedDB do navegador e os vínculos no acervo local. Salvar/reabrir conserva a prévia; erro de armazenamento não anuncia anexo adicionado. Remoção só se consolida ao salvar a ocorrência; **Voltar sem alterar** conserva anexos anteriores. Arquivo recém-adicionado e descartado é liberado. Falha ao salvar conserva arquivos ainda referenciados.
- Comprovantes e inspeções confirmadas permitem visualizar anexos, sem remover ou alterar conteúdo. Nomes legados não têm bytes recuperáveis e mostram prévia indisponível, sem inventar arquivos. URLs temporárias são liberadas ao fechar a prévia ou sair da tela.

## Limites preservados

ADR 005 mantém seleção declaratória de ator no MVP e perfil JWT separado; não há homologação de OIDC produtivo. E8–E12 da 005 não são concluídas pela união visual. Não há APK nesta entrega. Não criar endpoints ou migrations para acomodar dados demonstrativos.
