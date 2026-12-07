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
