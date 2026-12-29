# ADR 001 — Modelos explícitos nos fluxos operacionais

Decisão: aceita nesta tarefa.

## Contexto

Validações de revisão, tratamento e sync estavam distribuídas entre serviços e SQL. Precisamos testar decisões em Java puro e manter compatibilidade com os contratos existentes.

## Decisão

Modelar conceitos com comportamento por módulo, preservar projeções de consulta e portas existentes, e extrair coordenação do sync para `SyncService`. A abertura de NC durante selagem usa contrato público do proprietário e mantém a transação local. Não há JPA, pasta global model, repositório genérico ou classe de caso de uso para cada método sem consumidor independente.

## Alternativas e consequências

Espelhar cada tabela em um model criaria classes sem invariantes. Deixar todas as regras no SQL dificultaria caracterização de domínio. Centralizar toda a árvore em uma ordem única carregaria arquivos e tratamento desnecessariamente. A opção aceita usa modelos pequenos e preserva constraints, locks e savepoints; a consistência concorrente continua exigindo testes no PostgreSQL.
