# Features do MVP

## Implementação efetiva

| Feature | Disponível no backend | Limite atual |
|---|---|---|
| F01 Acesso e frota | JWT, escopos, usuário ativo, frentes, catálogos; equipamento com domínio, cadastro, detalhe, edição, transferência, baixa e histórico | Gestão do emissor OIDC externa; evolução de placa/patrimônio depende de contrato próprio |
| F02 Checklist | Caso de uso de publicação, grupos/itens, leitura por equipamento, versões sucessivas do mesmo modelo e replay por fingerprint; conteúdo publicado imutável | Uma categoria por modelo; edição do conteúdo é enviada integralmente ao publicar nova versão |
| F03 Execução | Ordem, revisão, lote, conflitos, pendências, PNG/JPEG verificados, download privado, histórico/conteúdo | Medições de horímetro e rascunho de classificação central ainda não implementados |
| F04 Documento | Selagem, NC com UUID, confirmação, PDF imutável, retificação com origem/motivo e reaproveitamento validado da NC | Sem certificado digital; geração PDF síncrona; arquivos em PostgreSQL |
| F05 Tratamento | Atribuição/prazo, intervenção submetida, ciclo, reprovação e aprovação por outro usuário | Uma intervenção por submissão; fotos de correção, reabertura e cancelamento de NC não têm endpoints |
| F06 Offline | Dispositivo proprietário, dependência, hash, recibo durável, conflito e sete tipos de comando compartilhados com o fluxo online | APK não incluído; leitura usa APIs completas, sem delta/tombstones/cursor de mudanças; binários pelo upload idempotente |
| F07 Kafka | Outbox, relay ordenado por agregado, inbox, retry, DLT, consulta e leitura de notificações | Push externo, replay operacional de DLT e painel de backlog ainda não automatizados |
| F08 Agenda e dados | Reserva/intervalo, cancelamento, atendimento por ID, indicadores, ranking, recorrência, produtividade e panorama | Histórico disponível como fatos; reconstrução temporal arbitrária e drill-down analítico especializado são evolução |
| Confiabilidade | Radar central: MTBF/MTTR, disponibilidade, R(t), serie mensal e Pareto por totais mensais declarados; fonte detalhavel e escopo historico | Coleta automatica por eventos/intervalos e retificacao de amostras ainda nao implementadas; contrato legado /indicators preservado |

Esses limites são diferenças concretas em relação ao superprompt expandido. Não se deve anunciar a implementação de um APK, push, assinatura certificada ou coleta de confiabilidade a partir da existência de uma interface ou de uma tabela no diagrama alvo.

## Fluxo operacional

1. Administrador provisiona usuário e frente; cadastra fabricante, categoria, modelo e equipamento, componentes e tipos de defeito.
2. Publica checklist compatível com a categoria. Técnico consulta frentes, equipamentos e perguntas pela API.
3. Opcionalmente cria reserva com ID próprio, responsável e intervalo. Sobreposição do mesmo equipamento é rejeitada.
4. Abre ordem e inicia revisão. Salva respostas por versão, envia evidências e consulta pendências.
5. Resolve obrigatoriedade, NA, observação, foto e classificação. Sela a revisão; respostas não conformes geram NCs.
6. Confirma o hash e a intenção. Emite PDF e vincula atendimento à reserva pelo ID da ordem.
7. Supervisor atribui NC. Responsável registra intervenção e a submete. Outro usuário verifica o ciclo corrente. Reprovação exige nova tentativa; aprovação conclui a NC.
8. Para corrigir conteúdo histórico, cria retificação da última revisão selada. A anterior e seus arquivos permanecem disponíveis.
9. Eventos comprometidos seguem por Kafka até notificações privadas. O painel usa registros centrais e mantém MTBF/MTTR indisponíveis sem coleta própria.

## Contrato de estados

Ordem usa `OPEN → IN_PROGRESS → COMPLETED`, com cancelamento permitido pelas transições do domínio. Início e conclusão possuem responsável e horário centrais. Revisão usa `DRAFT → SEALED`; retificação cria outro `DRAFT`. NC usa `OPEN → ASSIGNED → AWAITING_REVIEW → COMPLETED`; reprovação leva a `IN_PROGRESS`, que pode ser submetido novamente. `CANCELLED` existe no vocabulário da NC, mas não é transição pública desta versão. Agenda usa `RESERVED → FULFILLED` ou `CANCELLED`. O início pela programação preserva a reserva até atendimento por PDF e registra a OS/revisão em execucao_agendamento. A reserva iniciada exige tratar a OS para cancelamento, preservando o vínculo de execução.

## Critérios já exercitados

Persistência real, isolamento entre frentes, repetição de abertura, versão desatualizada, conteúdo publicado/selado imutável, idempotência do sync, evidência vinculada ao item correto, retificação sem duplicação, verificação independente com dois ciclos, PDF preservado, atendimento por ID, Kafka com replay e métricas sem amostra e sem dupla contagem. Consulte [validação](validation.md) para os comandos e os limites da evidência.
