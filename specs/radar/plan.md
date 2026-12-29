# Plano

Atualização da Feature 006: os refinamentos abaixo foram conciliados com as integrações da 005. Decisões vigentes de modos, ocultação, evidências, origem dos dados e validação estão na [união das features](../006-merge-features/integration-report.md). Números de validações antigas permanecem como evidência histórica.


Núcleo Java puro RadarMetrics para somas ponderadas, Pareto e modelo exponencial. RadarService coordena autorização e replay; RadarStore é a fronteira de persistência. JdbcRadarStore registra amostra/causas na transação local e lê todos os fatos autorizados da janela, sem truncar o denominador do Pareto. Não há escrita em tabelas de outros módulos.

V12 cria dados novos, sem backfill artificial. Constraints diferidas validam as causas ao commit; snapshots preservam frente e frota. Testes HTTP/PostgreSQL verificam fluxo real e testes Java verificam matemática e ausência de denominador.

Frontend Pareto: manter o estado de equipamento na página do radar. Um select direto no topo do panorama deriva as opções da consulta de confiabilidade; Todos os equipamentos restaura a amostra inteira. Os painéis recebem o equipamento por props, sem seletor duplicado nem callback de seleção no Pareto. Remover o antigo popup e seus listeners/estilos. CSS local usa tokens dos temas/transições e o hook de animação existente mantém limpeza e movimento reduzido. Vibração é melhoria progressiva na interação em ponteiro coarse.

Problema é estado local do painel: somente as causas têm essa discriminação na amostra. Select operacional extraído de Equipamentos para components/forms/FilterSelect para compartilhar rótulo, opções, reset e CSS entre consumidores reais. Reutilizar Recolhivel para a tabela: receita obtida com transitions-dev add accordion, compatível com os tokens --acc-expand/collapse/chevron/ease já instalados. Não adicionar dependência de runtime nem duplicar o Accordion.

Refinamento visual: estilos do Pareto concentram raio do card e dos controles; retirar o raio duplicado do card em RadarMetricasPagina.css. Problema e agrupamento ocupam duas colunas no desktop/tablet e uma até 430 px. Manter total e contexto dos selects, removendo título/descrição internos e legenda repetidos.
