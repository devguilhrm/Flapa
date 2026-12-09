# Plano

Núcleo Java puro RadarMetrics para somas ponderadas, Pareto e modelo exponencial. RadarService coordena autorização e replay; RadarStore é a fronteira de persistência. JdbcRadarStore registra amostra/causas na transação local e lê todos os fatos autorizados da janela, sem truncar o denominador do Pareto. Não há escrita em tabelas de outros módulos.

V12 cria dados novos, sem backfill artificial. Constraints diferidas validam as causas ao commit; snapshots preservam frente e frota. Testes HTTP/PostgreSQL verificam fluxo real e testes Java verificam matemática e ausência de denominador.
