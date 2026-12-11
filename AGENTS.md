# AGENTS.md — FLAPA

## Destino e contexto

Este arquivo está preparado para a raiz do novo repositório Spring Boot FLAPA. Ao preparar esse repositório, coloque o superprompt em `docs/implementation-prompt.md`. As instruções abaixo orientam o desenvolvimento do backend e seus contratos com frontend web e APK.

Construa um monólito modular com Clean Architecture, DDD e TDD. O produto permite executar ordens de serviço em equipamentos em campo, preservar respostas e evidências, tratar não conformidades até verificação e emitir documentos vinculados a revisões confirmadas. O APK precisa sobreviver à perda de conexão e ao reinício do processo. Kafka processa notificações a partir de eventos persistidos.

Leia o superprompt para as regras RB01–RB10, algoritmos A01–A05 e indicadores IND01–IND15. Leia a especificação da feature, os ADRs aplicáveis, o build e os testes existentes antes de alterar código. Respeite instruções explícitas do usuário e instruções de diretórios aplicáveis. Corrija documentação contraditória com a decisão aceita.

## Prioridade de produto

Entregue as seguintes features por fatias verticais. Cadastros e infraestrutura devem nascer na medida necessária para completar cada fluxo.

| Feature | Conteúdo | Evidência mínima de aceite |
|---|---|---|
| F01 Acesso e frota | Identidade, permissões por frente, equipamentos, modelos e lotação | Dois usuários de frentes distintas acessam somente seus dados, inclusive detalhes e downloads. |
| F02 Checklist publicado | Modelo, categoria, versão, grupos, itens e publicação | Uma versão publicada preserva perguntas/regras e bloqueia escrita indevida. |
| F03 Ordem de serviço e fotos | Revisão, respostas em lote, anomalias, medições, upload e pendências | Uma resposta e foto são recuperáveis pela API. Lote inválido faz rollback e cliente desatualizado recebe conflito. |
| F04 Confirmação e documento | Selagem, abertura idempotente de NC, confirmação, PDF e retificação | Reenvio preserva resultado único e retificação conserva o documento anterior. |
| F05 Correção verificada | Atribuição, prazo, ciclos, intervenção, evidência e decisão | Outro usuário aprova/reprova o ciclo corrente. Tentativa de aprovar ciclo antigo falha. |
| F06 APK offline | Preparação, persistência local, arquivos, fila, dependências, ACK e conflito | Fechar/reabrir o APK e perder um ACK preserva o conteúdo sem duplicar ordem de serviço. |
| F07 Notificações Kafka | Outbox, publicação, inbox, destinatários, push, retry e DLQ | Broker indisponível preserva evento. Replay preserva unicidade da notificação. |
| F08 Agenda e indicadores | Reserva, atendimento por ID, fórmulas centrais e detalhamento | Duas reservas no mesmo dia são distinguidas. Cada indicador corresponde aos registros de origem. |

F01–F06 constituem o fluxo operacional central. F07 integra o escopo solicitado. F08 entra após existirem fatos persistidos confiáveis. MTBF/MTTR dependem de coleta e definição de falha; exponha indisponibilidade enquanto faltar base. Evite antecipar editor avançado, microserviços, telemetria, cache agregado ou recursos de certificado sem necessidade da feature.

Na primeira fatia, implemente apenas a base de F01/F02 necessária para iniciar F03. Complete segurança, cadastro e suas invariantes antes de encerrar essas features. Prepare o protocolo F06 junto dos contratos F03/F04 para preservar UUIDs e idempotência desde o início.

## Ciclo obrigatório de trabalho com TDD

1. Identifique a regra e um exemplo observável de sucesso ou falha. Registre aceites e contrato na especificação da feature.
2. Escreva o teste de comportamento antes da alteração de produção. Execute-o e confirme a falha esperada. Erro de ambiente, dependência ou compilação não comprova o cenário de negócio.
3. Implemente o menor comportamento completo que satisfaz o cenário pelo ponto de entrada adequado.
4. Execute novamente o teste e os testes afetados. Refatore nomes, responsabilidades e duplicação mantendo o resultado.
5. Acrescente casos de autorização, concorrência, retry ou falha parcial quando pertinentes à operação.
6. Execute a verificação da fatia e atualize contrato/documentação alterados. Relate resultados realmente observados.

Para um bug, escreva a regressão que reproduz a falha e confirme que a correção a resolve. Em refatoração sem mudança de comportamento, execute a cobertura existente e acrescente caracterização somente quando houver lacuna. Alterações apenas documentais exigem revisão de conteúdo e referências.

### Desenho de testes

- Teste invariantes e resultados observáveis. Evite testar getters, setters triviais e detalhes privados por reflexo da implementação.
- Testes de domínio usam Java puro, Clock fixo e IDs previsíveis. Casos de uso podem usar fakes de portas externas.
- Use mocks em fronteiras cujo comportamento interessa ao caso. Evite mockar cada objeto do domínio ou verificar sequência interna irrelevante.
- Integração executa migrations no PostgreSQL. Locks, índices parciais, exclusões e triggers precisam ser comprovados nesse motor.
- Concorrência usa conexões/transações independentes e coordenação determinística. Evite depender de sleeps arbitrários.
- Kafka exige cenários de duplicidade, falha entre passos, replay e ordem por agregado.
- Contratos verificam JSON, nulabilidade, paginação, erros, enums e compatibilidade do protocolo offline.
- Use teste arquitetural para provar dependências e visibilidade dos módulos. Avalie ArchUnit e, se adotado, Spring Modulith.
- Trate cobertura como diagnóstico. O aceite exige demonstração das regras críticas e dos caminhos de falha.

## Estrutura e direção das dependências

O backend usa Java 25. Fixar Spring Boot estável oficialmente compatível, JDK 25 em desenvolvimento/CI/runtime e alvo de compilação 25 no Maven. Verificar compatibilidade dos plugins de teste, cobertura e análise de bytecode antes de fechar E01. A toolchain Android possui configuração própria. [Requisitos Spring Boot](https://docs.spring.io/spring-boot/system-requirements.html)

Organize por capacidade de negócio. Cada módulo pode conter `api`, `domain`, `application`, `adapters` e `configuration`, criados quando necessários.

```text
com.asagitech.management
  bootstrap
  serviceorders
    api
    domain
    application
    adapters/in/http
    adapters/out/persistence
    adapters/out/modules
    configuration
  nonconformities
  synchronization
  notifications
```

- `domain` contém agregados, entidades, objetos de valor, políticas e eventos de negócio. Permanece independente de Spring, JPA, HTTP e Kafka.
- `application` coordena casos de uso, autorização contextual e portas. Transações são aplicadas em composição externa/decoradores, com limite explícito.
- `api` expõe o contrato Java público do módulo. Outros módulos usam esse contrato e referências por ID.
- Adaptadores HTTP recebem DTOs e traduzem respostas/erros. Regras de negócio residem no núcleo.
- Adaptadores de persistência mapeiam domínio e banco. Entidades JPA e DTOs HTTP não atravessam as fronteiras internas.
- `configuration` conecta implementações. `bootstrap` inicia o executável.

Mantenha um deploy de backend. Chamadas internas entre módulos usam Java. Kafka atende a integração assíncrona de notificações. Cada módulo possui seu caminho de escrita. Consultas analíticas entre módulos usam contrato de leitura documentado.

Selagem, criação de NC, auditoria e outbox compartilham uma transação local quando compõem a mesma garantia. Use contratos dos módulos proprietários e teste rollback total. Estabeleça ordem global de locks e cubra disputas de criação com constraints únicas.

## DDD orientado ao comportamento

- Use o glossário FLAPA. Distingua ordem de serviço, revisão, resposta, anomalia, NC, falha, ciclo e confirmação.
- Agregados protegem transições e invariantes por operações como `seal`, `submit` e `review`.
- Evite setters públicos que permitam saltar transições. DTO de atualização livre não substitui um comando de negócio.
- Objetos de valor justificam-se por semântica ou validação compartilhada, como intervalo e medição.
- Defina agregado pela consistência necessária. Evite carregar toda a árvore de equipamento, ordens de serviço, arquivos e NCs numa operação.
- Eventos descrevem fatos ocorridos. Comandos representam intenção e podem ser rejeitados.
- Repositórios de escrita trabalham com agregados. Consultas podem retornar projeções.
- Portas de relógio, armazenamento, identidade e mensageria são justificadas por fronteiras reais. Interfaces de casos de uso só são necessárias quando materializam contrato consumido.

## Critérios contra código desnecessário

Antes de criar função, classe, interface, tabela ou dependência, identifique a regra atendida, o consumidor e a responsabilidade. Registre uma decisão curta na revisão quando a motivação não for evidente no código.

| Construção | Quando se justifica | Sinal para simplificar |
|---|---|---|
| Função auxiliar | Nomeia uma regra, reduz complexidade relevante ou reutiliza comportamento | Apenas renomeia uma chamada sem tornar a intenção mais clara. |
| Interface | Define porta externa, contrato de módulo ou substituição real | Duplica classe interna sem fronteira ou consumidor. |
| Wrapper/decorador | Faz tradução, autorização, transação, retry ou observabilidade necessária | Apenas encadeia chamadas sem responsabilidade. |
| Factory/builder | Protege construção complexa ou invariantes | Substitui construtor simples sem benefício verificável. |
| Serviço de domínio | Regra entre conceitos que não pertence naturalmente a uma entidade | Concentra CRUD e transfere todo comportamento para fora dos agregados. |
| Abstração compartilhada | Une a mesma regra e preserva as diferenças dos consumidores | Generaliza por semelhança sintática ou expectativa futura. |
| Biblioteca nova | Resolve necessidade atual com custo proporcional | Duplica capacidade instalada ou serve a feature futura. |

Uma porta pode ter uma implementação e continuar necessária pela fronteira arquitetural. Funções podem ter um consumidor e melhorar legibilidade. Avalie responsabilidade e clareza, sem metas artificiais de quantidade de arquivos ou linhas.

Pesquise consumidores antes de remover código. Considere injeção, reflexão, serialização, migrations e compatibilidade de API. Remova auxiliares que ficaram sem uso após a alteração. Evite classes `Utils`, `Manager` e serviços genéricos sem responsabilidade definida. Prefira nomes do negócio, composição e fluxo legível.

## Invariantes do MVP

| Regra | Garantia exigida |
|---|---|
| Acesso | Usuário ativo, dispositivo próprio quando aplicável e permissão/frente em lista, detalhe, upload, download e indicador. |
| Lotação | Uma aberta por equipamento, intervalos sem sobreposição e histórico preservado. |
| Checklist | Conteúdo publicado imutável e item pertencente à versão da revisão. |
| Revisão | Um rascunho por ordem de serviço, lote atômico e versão incrementada também ao alterar filhos. |
| Evidência | Bytes persistidos/verificados e exatamente um alvo autorizado. |
| Selagem | Pendências resolvidas, manifesto determinístico e NC idempotente por anomalia. |
| Retificação | Origem/motivo, revisão anterior preservada e vínculo de NC existente validado. |
| Tratamento | Ciclo identificado, ações congeladas ao submeter, verificador diferente do executor e decisão sobre ciclo corrente. |
| Documento | PDF, confirmação e hash correspondem ao conteúdo específico preservado. |
| Histórico | Ator autenticado e horário central. Mudança de cadastro não reescreve a frente histórica. |

## Banco alvo e migrations

O alvo proposto é PostgreSQL com migrations Flyway. Avalie chaves candidatas e dependências funcionais para 3FN. A presença de UUID não comprova normalização.

Ao retirar campos redundantes, preserve as garantias. Resposta deriva versão pela revisão. Item deriva versão pelo grupo. Triggers/constraints protegem compatibilidade e unicidade onde FKs simples forem insuficientes. Teste escritas diretas que violem essas regras.

Uma migration deve registrar os dados que transforma, invariantes, backfill e validação. Preserve revisões, arquivos e hashes históricos. Alterações já aplicadas em ambientes compartilhados evoluem por migrations novas. Documente redundância temporal de snapshots e projeções com mecanismo de reconciliação.

Índices são escolhidos a partir de consultas reais, unicidades e constraints. Evite migration para um indicador que pode começar como consulta. Paginação e escopo devem ocorrer antes da agregação lógica dos resultados autorizados.

## Offline e Kafka

APK pode usar Java ou Kotlin. Registre a escolha quando o projeto mobile existir. Backend Java e protocolo HTTP permanecem independentes dessa escolha.

Para offline, persistir edição e operação local atomicamente. Cada operação tem UUID, agregado, versão-base, dependências e payload imutável após envio iniciado. Mesma chave/conteúdo recupera resultado. Mesma chave com outro corpo gera conflito. ACK só é confirmado após resultado central persistido.

Backend online e sync invocam os mesmos casos de uso. Autorização é revalidada no recebimento. Arquivos pendentes impedem selagem quando obrigatórios. Conflitos preservam conteúdo e exigem resolução explícita. Retenção de ACK, tombstone e cursor acompanha a janela offline suportada.

Kafka usa outbox na mesma transação do negócio. Publicador pode repetir evento após falha. Inbox e unicidades tornam o consumidor idempotente. Offset vem após commit. Preserve ordem por agregado no relay e avalie versão ao consumir. Push possui tentativas e estados próprios. DLQ permite replay com identidade original. Kafka indisponível exige backlog durável e observável.

## Métricas confiáveis

Cada métrica informa fórmula versionada, filtros, instante de apuração, unidade, amostra e origem detalhável. Aplique autorização e frente histórica. Retificações não duplicam ordens de serviço. Anexos/ações não multiplicam contagens. Denominador zero retorna null para razões/médias.

Agenda reconhece atendimento por programacao_id. NC é contada por ID conforme população definida. Tempo até conclusão de NC inclui espera e verificação. MTBF/MTTR exigem falhas e intervalos validados. Exemplos locais permanecem identificados e excluídos dos totais operacionais centrais.

## Especificação e comandos

Use `specs/<feature>/spec.md`, `plan.md` e `tasks.md` para comportamento, desenho e trabalho verificável. Uma alteração pequena pode atualizar a especificação existente. Use ADR para decisão duradoura com alternativas e impacto. Verifique a versão instalada do Spec Kit e seus comandos antes de executá-los.

Na primeira entrega, configure Maven Surefire para `*Test` e Failsafe para `*IT`, incluindo testes arquiteturais no ciclo `verify`. Confirme os comandos no pom e no CI antes de registrá-los como validados.

```powershell
# Após criar o Maven Wrapper e configurar o pom
.\mvnw.cmd -version
.\mvnw.cmd '-Dtest=NomeDoTeste' test
.\mvnw.cmd '-Dit.test=NomeDaIntegracaoIT' verify
.\mvnw.cmd verify
```

Em ambiente POSIX, use `./mvnw`. Os nomes acima são exemplos de seleção e devem ser substituídos pelos testes existentes. Configure containers e dependências locais conforme o repositório. Reporte indisponibilidade de infraestrutura que impeça testes. Nunca apresente teste pulado ou não executado como aprovação.

## Definição de pronto por feature

- Caso de uso funciona pelo contrato HTTP ou consumidor real previsto.
- Testes relevantes demonstram sucesso, negativa e falhas concorrentes/reenvio quando aplicáveis.
- Migrations, constraints e autorização foram verificadas no ambiente apropriado.
- Regras arquiteturais passam e não há novos consumidores cruzando internals de módulos.
- Helpers, imports e dependências criados têm uso efetivo.
- OpenAPI, eventos, protocolo offline e documentação alterados estão coerentes.
- Relatório da entrega indica comportamento, validação executada, decisões e limitações concretas.

Antes de encerrar, compare o diff com o escopo da feature. Preserve trabalho do usuário. Corrija falhas introduzidas e conclua etapas autorizadas. Solicite decisão somente quando houver ambiguidade de negócio relevante, ação destrutiva ou bloqueio real.

## Referências

As fontes orientam a estrutura das instruções e as práticas. Comandos específicos de outros projetos precisam de adaptação ao build FLAPA.

- O formato AGENTS.md oferece um local previsível para contexto, ambiente e validação. [Formato e exemplos](https://github.com/agentsmd/agents.md)
- O Spec Kit demonstra encaminhamento para documentos arquiteturais e evidência de regressão. [AGENTS.md do Spec Kit](https://github.com/github/spec-kit/blob/main/AGENTS.md)
- Fronteiras e dependências podem ser verificadas por ferramentas JVM. [Spring Modulith](https://github.com/spring-projects/spring-modulith) e [ArchUnit](https://github.com/TNG/ArchUnit)
- Modelagem e testes devem acompanhar regras observáveis. [DDD Library](https://github.com/ddd-by-examples/library), [Clean Architecture Java](https://github.com/mattia-battiston/clean-architecture-example) e [TDD](https://github.com/testdouble/contributing-tests/wiki/Test-Driven-Development)

## Convenção adotada neste repositório

Arquivos, classes, métodos e pacotes usam inglês. Documentação e mensagens de negócio usam português. ServiceOrder significa ordem de serviço. Consulte docs/architecture.md e docs/project-structure.md para o estado implementado. O modelo alvo está em docs/database/target-model.dbml.

## Convenção de commits

Sempre siga o padrão de https://github.com/iuricode/padroes-de-commits ao criar commits: `:emoji: tipo(escopo opcional): descrição`. Escolha o tipo e o emoji conforme a alteração e escreva uma descrição curta em português.
