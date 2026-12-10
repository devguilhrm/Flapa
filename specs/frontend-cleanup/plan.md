# Plano de implementação

1. Comparar AGENTS, arquitetura e inventário do backend com os consumidores React.
2. Manter a base `16637eb` do frontend e conferir commits de Jônathas e Gleidson.
3. Corrigir importação de dados e tipos conflitantes.
4. Recuperar a lista anterior a `1495862`, mantendo o calendário e os filtros posteriores. Executar regressão da lista antes da implementação.
5. Separar seções da página de ordens e extrair contrato, cálculos, consolidação e leitura local da visão geral.
6. Aplicar Prettier, verificar fronteiras por AST TypeScript e preparar CI npm.
7. Validar e commitar somente no repositório FLAPA, branch `feature-003`.

As compatibilidades de imports existentes são mantidas onde há consumidores. A revisão documenta essas pontes e evita declarar uma migração modular completa do legado.
