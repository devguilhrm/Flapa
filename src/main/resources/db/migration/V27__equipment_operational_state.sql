-- Sem backfill: os eixos ainda não declarados permanecem nulos.
ALTER TABLE equipamento
  ADD COLUMN disponibilidade varchar(11) CHECK (disponibilidade IN ('AVAILABLE', 'MAINTENANCE')),
  ADD COLUMN operacao varchar(9) CHECK (operacao IN ('STOPPED', 'OPERATING'));

-- Cada declaração preserva o valor do eixo alterado, além do motivo e da autoria já auditados.
ALTER TABLE historico_equipamento
  ADD COLUMN disponibilidade varchar(11) CHECK (disponibilidade IN ('AVAILABLE', 'MAINTENANCE')),
  ADD COLUMN operacao varchar(9) CHECK (operacao IN ('STOPPED', 'OPERATING')),
  ADD CONSTRAINT historico_equipamento_estado_declarado CHECK (
    (disponibilidade IS NOT NULL) = (acao = 'AVAILABILITY_CHANGED')
    AND (operacao IS NOT NULL) = (acao = 'OPERATION_CHANGED')
  );
