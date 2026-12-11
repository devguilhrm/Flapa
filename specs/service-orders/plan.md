# Plano aplicado

Java 25, Spring Boot, JDBC/PostgreSQL/Flyway; domínio e casos de uso desacoplados de frameworks. Implementações por capacidade; DTOs HTTP separados do domínio. Transações e savepoints externos via porta. Arquitetura verificada por ArchUnit. Kafka para notificações com outbox/inbox, sem particionar o backend em serviços.

Validação de persistência e locks no PostgreSQL real temporário; Kafka embarcado para transporte/replay. API de sincronização reutiliza casos de uso. PDF usa manifesto canônico. Os guias de arquitetura e banco registram as decisões e os limites de cada modelo.

## Apresentação da consulta — 11/12/2026

Preservar os componentes, hooks, nomes e diretórios de `frontend/src/modules/inspecoes/registros`. Reorganizar os painéis existentes e ajustar seu CSS com escopo em `.pagina-inspecoes`, sem importar estilos privados de Equipamentos. Reutilizar `AbasDeslizantes`, `CardResize` e ícones existentes. Aplicar as skills locais `transitions-dev` (Card resize/Tabs sliding) e `responsive-design`, respeitando `frontend/DESIGN.md`.

Antes da implementação, testar quantidade anunciada, limpeza de busca/situação e preservação dos totais. Executar a suíte de apresentação afetada, tipagem, suíte completa, formatação, arquitetura e build. Verificação visual usa a rota real e compara temas, larguras e movimento reduzido; registrar limites concretos se navegador estiver indisponível.

`useRolagemFiltros` é compartilhado pelos três painéis. Compara os filtros anteriores e inicia `window.scrollTo` no próximo quadro; confirma o destino após a duração CSS da expansão, com pequena margem. Limpa quadro, timer e listener quando novos filtros chegam ou a seção desmonta. Movimento reduzido rola imediatamente. `ResumoNaoConformidades` compartilha a mesma população geral entre tratamento e últimas ocorrências. O componente de tabela mantém ícones opcionais; sua apresentação na Home não recebe os estilos locais da página de ordens.
