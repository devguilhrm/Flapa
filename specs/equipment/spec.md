# Fluxo completo de equipamentos no backend

## Escopo

Completar F01 pelo contrato HTTP: catálogos de fabricante/categoria/modelo, cadastro de equipamento, listagem paginada, detalhe, edição cadastral com versão-base, transferência, histórico de lotações e baixa com motivo. Preservar a frente histórica de ordens, documentos e NCs.

## Aceites

- Usuário ativo e escopo adequado em cada comando; autorização por frente também em detalhe e histórico.
- Cadastro normaliza frota, valida modelo e cria equipamento/lotação/histórico atomicamente.
- Frota única; edição concorrente retorna conflito sem sobrescrever alterações.
- Transferência exige autorização na origem e destino, bloqueia equipamento, encerra intervalo anterior e abre o seguinte sem sobreposição.
- Transferência não reescreve a frente das ordens existentes.
- Baixa preserva registros, exige motivo/ator/instante e impede novas ordens e reservas.
- Reenvio do mesmo comando recupera resultado; outra intenção com mesma chave conflita.
- Histórico preservado e escritas concorrentes comprovadas no PostgreSQL.
- Contratos HTTP, OpenAPI, migrations e modelo aplicado coerentes.

## Política aplicada aos registros em andamento

Transferência não altera a frente histórica de ordens e reservas. Baixa impede novas ordens e reservas, preservando as execuções existentes e seus contratos de autorização. Nenhum registro relacionado é cancelado automaticamente. A lotação corrente permanece consultável na baixa para autorizar detalhe e histórico.

## Disponibilidade e operação

O gestor da frente altera cada eixo de um equipamento ativo com motivo e versão esperada. Disponibilidade aceita `AVAILABLE` ou `MAINTENANCE`. Operação aceita `STOPPED` ou `OPERATING`. Um comando informa somente o eixo que pretende alterar. Em registros legados e novos sem declaração, cada eixo é nulo e a tela exibe “Não informado”. Cadastro, lotação, disponibilidade, operação e liberação conservam significados próprios.

`POST /api/v1/catalog/equipment/{id}/operational-state` recebe `expectedVersion`, `reason` e exatamente um de `availability` ou `operation`. A resposta, o detalhe e a lista devolvem ambos os eixos. A alteração congela o valor declarado no histórico com ator, horário e versão. Reenvio idêntico da última alteração recupera a versão produzida. Versão obsoleta com outro valor recebe 409. Baixa e reativação preservam as informações declaradas.
