-- Preserva ordens/revisões/documentos anteriores. Não infere início/conclusão de selagem legada.
ALTER TABLE ordem_servico DROP CONSTRAINT ordem_servico_situacao_check;
ALTER TABLE ordem_servico DROP CONSTRAINT ordem_servico_check;
ALTER TABLE ordem_servico ADD COLUMN responsavel_id uuid REFERENCES usuario(id);
ALTER TABLE ordem_servico ADD COLUMN iniciada_em timestamptz;
ALTER TABLE ordem_servico ADD COLUMN concluida_em timestamptz;
ALTER TABLE ordem_servico ADD CONSTRAINT ordem_situacao CHECK (situacao IN ('OPEN','IN_PROGRESS','COMPLETED','CANCELLED'));
ALTER TABLE ordem_servico ADD CONSTRAINT ordem_cancelamento CHECK (
 (situacao='CANCELLED' AND cancelada_em>=aberta_em AND length(trim(motivo_cancelamento))>0)
 OR (situacao<>'CANCELLED' AND cancelada_em IS NULL AND motivo_cancelamento IS NULL));
ALTER TABLE ordem_servico ADD CONSTRAINT ordem_execucao CHECK (
 (iniciada_em IS NULL)=(responsavel_id IS NULL)
 AND (iniciada_em IS NULL OR iniciada_em>=aberta_em)
 AND (situacao NOT IN ('IN_PROGRESS','COMPLETED') OR iniciada_em IS NOT NULL)
 AND (situacao='COMPLETED')=(concluida_em IS NOT NULL)
 AND (concluida_em IS NULL OR concluida_em>=iniciada_em));
CREATE INDEX ordem_responsavel_inicio ON ordem_servico(responsavel_id,iniciada_em,id);
