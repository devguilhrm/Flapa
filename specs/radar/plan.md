# Plano

Núcleo Java puro RadarMetrics para somas ponderadas, Pareto e modelo exponencial. RadarService coordena autorização e replay; RadarStore é a fronteira de persistência. JdbcRadarStore registra amostra/causas na transação local e lê todos os fatos autorizados da janela, sem truncar o denominador do Pareto. Não há escrita em tabelas de outros módulos.

V12 cria dados novos, sem backfill artificial. Constraints diferidas validam as causas ao commit; snapshots preservam frente e frota. Testes HTTP/PostgreSQL verificam fluxo real e testes Java verificam matemática e ausência de denominador.

Frontend Pareto: manter o estado de equipamento na página do radar, passando o callback pelo contrato público de apresentação de manutenção. O painel deriva opções da amostra existente e filtra antes do cálculo do Pareto; Toda a frota restaura a amostra inteira. CSS local usa tokens dos temas/transições e o hook de animação existente mantém limpeza e movimento reduzido. Vibração é melhoria progressiva na interação em ponteiro coarse.

Problema é estado local do painel: somente as causas têm essa discriminação na amostra. Select operacional extraído de Equipamentos para components/forms/FilterSelect para compartilhar rótulo, opções, reset e CSS entre consumidores reais. Reutilizar Recolhivel para a tabela: receita obtida com transitions-dev add accordion, compatível com os tokens --acc-expand/collapse/chevron/ease já instalados. Não adicionar dependência de runtime nem duplicar o Accordion.

Refinamento visual: estilos do Pareto concentram raio do card e dos controles; retirar o raio duplicado do card em RadarMetricasPagina.css. Filtros ocupam três colunas no desktop, duas com agrupamento abaixo até 700 px e uma até 430 px. Manter total e contexto dos selects, removendo título/descrição internos e legenda repetidos.
