-- Versões anteriores preservam perguntas, regras e hashes, com instrução ausente.
ALTER TABLE item_checklist ADD COLUMN instrucao text
  CHECK (instrucao IS NULL OR char_length(instrucao) BETWEEN 1 AND 4000);
