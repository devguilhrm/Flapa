# Prompt de execução — equipamento, inspeção e checklist

Executar nesta branch, preservando alterações existentes e seguindo AGENTS.md. Inspeção é ordem de serviço + revisão; não criar agregado paralelo.

1. Ler arquitetura, contratos, migrations e testes. Registrar aceites observáveis antes da produção.
2. Completar equipamento: domínio com identidade, frota normalizada, modelo, frente, ativo e versão; casos de uso de cadastro, detalhe, edição, transferência, baixa e histórico. Autorizar origem/destino, usar lock de equipamento e transação; preservar frente histórica das ordens. Não cancelar registros relacionados automaticamente.
3. Checklist: mover coordenação de publicação para aplicação, validar versão/grupos/itens no domínio, manter imutabilidade no PostgreSQL e contratos HTTP existentes.
4. Inspeção: consumir os mesmos casos de uso de ordem/revisão no HTTP e sync; verificar incompatibilidade de item, lote atômico, concorrência, evidência, selagem, confirmação, documento e retificação. Preservar UUIDs e erros publicados.
5. Escrever regressões antes das mudanças e observar falha de negócio. Testar domínio puro, autorização HTTP, PostgreSQL, rollback, retry e arquitetura. Não contar compilação quebrada como teste vermelho.
6. Atualizar migrations incrementalmente, documentação, OpenAPI e modelo aplicado. Executar Maven verify com Java 25. Relatar testes reais e pendências.

Transferência preserva a execução histórica; baixa impede novas operações. Tratamento de pendências não será implementado como cancelamento automático. Cadastro/edição global de fabricante e categoria exige catalog:write; operações de equipamento exigem também frente autorizada.
