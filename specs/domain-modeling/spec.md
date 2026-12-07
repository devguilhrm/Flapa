# Modelagem explícita do domínio

Preservar JSON, UUIDs, códigos de erro, locks e transações existentes ao mover decisões de negócio para Java puro. Modelos são consumidos pelos casos de uso reais. Confirmação é um fato associado à revisão selada; retificação cria outra revisão sem mudar o estado da anterior.

## Aceites

- Ordem reconstituída preserva frente histórica, estado e versão; cancelamento não aceita versão antiga.
- Revisão protege edição, lote completo, selagem e concordância com hash. Lote inválido não altera conteúdo ou versão.
- Checklist valida grupos, itens e códigos antes da escrita e congela conteúdo publicado.
- Evidência preserva bytes por cópia defensiva e calcula hash no servidor; validação de imagem atende também chamadas fora do HTTP.
- NC e ciclo protegem executor, versão, decisão independente e identidade do ciclo corrente.
- Reserva protege intervalo e transições por versão; conflito entre reservas continua protegido no PostgreSQL.
- Operação offline imutável protege identidade de conteúdo e dependência; recibo continua sendo persistido na transação externa com savepoint para rejeições.
- HTTP, sync e Kafka existentes continuam operacionais; arquitetura impede dependências de frameworks no núcleo.

Extensões do modelo alvo (APK local, fotos de correção, edição incremental de intervenção) não podem ser declaradas implementadas pela simples extração de modelos. Regras novas exigem regressão vermelha; extrações preservam caracterização existente.
