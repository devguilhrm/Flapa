# Ajuda de execução

O ponto de entrada é [README.md](README.md). Configure Java 25 na sessão antes de chamar o Maven Wrapper. Execute `mvnw.cmd verify` para incluir PostgreSQL/Kafka; `mvnw.cmd test` não executa os testes `*IT`.

Veja [operação](docs/operations.md), [API](docs/api-guide.md) e [arquitetura](docs/architecture.md). O perfil `base` serve apenas ao health.
