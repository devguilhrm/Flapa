# Plano aplicado

Java 25, Spring Boot, JDBC/PostgreSQL/Flyway; domínio e casos de uso desacoplados de frameworks. Implementações por capacidade; DTOs HTTP separados do domínio. Transações e savepoints externos via porta. Arquitetura verificada por ArchUnit. Kafka para notificações com outbox/inbox, sem particionar o backend em serviços.

Validação de persistência e locks no PostgreSQL real temporário; Kafka embarcado para transporte/replay. API de sincronização reutiliza casos de uso. PDF usa manifesto canônico. Os guias de arquitetura e banco registram as decisões e os limites de cada modelo.
