# preparacao_revisao — preparação e leituras declaradas

[Índice das entidades](README.md) · [ADR 006](../../adr/006-inspection-preparation.md)

Proprietário: `serviceorders`. Introduzida na V23; sem backfill. Não é fonte de leituras automáticas nem configuração dos medidores do modelo.

| Campo | Tipo/papel |
|---|---|
| id | UUID da operação imutável; replay recupera seu recibo |
| revisao_id | FK da revisão à qual pertence o conteúdo |
| ator_id | FK do ator operacional declarado |
| versao_base | Versão usada no comando; única por revisão, recibo = base + 1 |
| local_execucao / operador | Texto de até 200 caracteres, vazio permitido |
| observacao | Texto de até 4000 caracteres, vazio permitido |
| motivo_correcao | V29, motivo da decisão do gestor para alterar leitura herdada de revisão selada |
| horimetro | NUMERIC não negativo, até 16 dígitos inteiros e duas casas |
| quilometragem | NUMERIC inteiro não negativo, até 18 dígitos |
| observada_em | Instante declarado, obrigatório quando há leitura |
| recebida_em | Relógio central após adquirir locks; não editável pela interface |

Snapshot temporal: as versões anteriores permanecem intactas. A preparação vigente da revisão é a maior versão-base. Retificação sem comando próprio herda a preparação de origem; um comando novo não muda o manifesto/PDF anterior. Equipamento e frente são derivados pela revisão/OS, sem replicar essas FKs no registro.

`InspectionPreparation` valida texto/decimal/instante e sequência em Java puro. `PreparationService` revalida acesso, serializa por equipamento e revisão e recupera o recibo. `PreparationRepository` é a porta de histórico/consulta. `JdbcPreparationRepository` escreve somente dados de Execução e lê as leituras da própria revisão e das últimas revisões com conteúdo de outras OSs do equipamento. `PreparationController` recebe o comando tipado; `OrderResponses` projeta os decimais como strings no JSON de leitura.

A V29 registra motivo imutável e exige gestor ativo para alterar medidores ou instante herdados da origem selada. A API inclui o motivo no recibo e na consulta. Alterações apenas de contexto conservam a regra da preparação. Legado permanece sem motivo cadastrado.

O trigger V23 verifica rascunho, versão e ator ativo, rejeita regressões e grava incremento/auditoria atomicamente. A ordem é equipamento → OS → revisão. UPDATE/DELETE são recusados. CHECKs recusam precisão inválida sem arredondamento silencioso. O índice da OS por equipamento atende a consulta real da sequência.

`InspectionPreparationIT` demonstra replay, autorização, conteúdo selado, herança de retificação, sequência em OSs distintas e dentro da mesma OS, concorrência e SQL direto. `InspectionPreparationTest` cobre capacidade/precisão e comparação temporal sem frameworks. Configuração obrigatória por modelo, reset formal e projeção global da última leitura continuam nos aceites residuais.
