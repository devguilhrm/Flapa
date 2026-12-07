# Convenções de commit

As mensagens seguem Conventional Commits, com título e detalhamento em português.

```text
tipo(escopo): descrição objetiva em português

Contexto: problema ou necessidade atendida.

Alterações:
- comportamento implementado e sua finalidade;
- decisões ou limites relevantes para revisar a mudança.

Validação: verificações realmente executadas, sem declarar teste futuro como aprovado.
```

## Tipos e escopos

| Tipo | Uso |
|---|---|
| `feat` | Nova funcionalidade de negócio |
| `fix` | Correção de comportamento |
| `refactor` | Reorganização sem mudança de comportamento |
| `test` | Testes e cenários de regressão |
| `docs` | Documentação, diagramas e especificações |
| `build` | Maven, dependências e empacotamento |
| `ci` | Automação do pipeline |
| `chore` | Manutenção do repositório |

Escopos sugeridos: `platform`, `database`, `access`, `fleet`, `checklists`, `serviceorders`, `nonconformities`, `documents`, `synchronization`, `notifications`, `scheduling` e `analytics`. Os escopos acompanham os nomes ingleses dos módulos; a explicação é escrita em português. Commits históricos com `catalog` permanecem preservados.

## Separação de responsabilidades

Cada commit deve permitir entender uma alteração coesa. Evitar misturar funcionalidades independentes, ajustes de ambiente e documentação sem relação. Quando um teste é específico da feature, mantê-lo com a implementação; testes de integração que atravessam vários módulos podem constituir um commit próprio, com essa abrangência explícita.

Migrations fazem parte do comportamento que sustentam. No histórico inicial, o esquema existente foi agrupado como fundação de persistência para tornar revisáveis suas constraints e proteções. Evoluções futuras devem colocar a nova migration junto da feature correspondente. Migrations já publicadas não devem ser reescritas para acomodar mudanças de negócio.

Na importação inicial deste projeto, os commits registram fatias do código já existente. Eles não recriam cronologicamente o ciclo TDD observado durante o desenvolvimento. A evidência de execução se refere ao conjunto final, conforme [validação](validation.md); não significa que cada ponto intermediário do histórico foi testado isoladamente.

Usar `!` no tipo/escopo e um rodapé `BREAKING CHANGE:` quando houver quebra de contrato, explicando impacto e migração em português. Não adicionar um número de issue inexistente, coautor ou assinatura que não corresponda à autoria real.

## Exemplos

```text
feat(serviceorders): preservar revisões seladas e permitir retificação

Contexto: corrigir o conteúdo executado sem sobrescrever o histórico confirmado.

Alterações:
- criar nova revisão com origem e motivo;
- conservar respostas e evidências da revisão anterior;
- validar o reaproveitamento da não conformidade existente.

Validação: descrever aqui os cenários e comandos efetivamente executados.
```

```text
fix(synchronization): rejeitar reutilização de chave com outro conteúdo

Contexto: impedir que uma operação offline alterada receba o recibo de outro comando.

Alterações:
- comparar o hash do corpo com o registro persistido;
- retornar conflito preservando o recibo original.

Validação: descrever a regressão reproduzida e o resultado após a correção.
```

## Antes de publicar

Branches de feature usam `feature-NNN-nome` com sequência única: 001 para modelagem de domínio, 002 para organização arquitetural e o próximo número livre para cada feature nova. Conferir branches locais e remotas antes de escolher o número; não iniciar duas features diferentes com o mesmo índice. A renomeação preserva commits e deve ser confirmada no remoto antes de retirar o nome antigo.

Revisar `git diff --cached` e os arquivos selecionados. Não versionar `.env`, tokens, logs, `target`, binários temporários ou credenciais. Executar a verificação adequada à mudança e registrar seus limites. Publicar sem reescrever histórico compartilhado ou usar force push por conveniência.
