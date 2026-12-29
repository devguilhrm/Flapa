# Plano

Extrair modelos por módulo, mantendo projeções de leitura separadas. Serviços coordenam acesso e transação; agregados validam comandos; JDBC persiste decisões sob locks/constraints existentes. Sem ORM, repositório genérico ou agregados para cadastros simples.

Validar primeiro cobertura atual, depois testes puros dos modelos e regressões de falhas observáveis. Executar verify com PostgreSQL real e Kafka embarcados já adotados pelo build. Não adicionar Testcontainers apenas para substituir infraestrutura existente equivalente.
