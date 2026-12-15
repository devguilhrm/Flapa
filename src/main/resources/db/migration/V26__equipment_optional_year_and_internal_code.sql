-- Campos opcionais aprovados em 15/12/2026. Legado permanece NULL; sem backfill inventado.
-- Código interno não substitui série física e não é recalculado em transferências.
ALTER TABLE equipamento ADD COLUMN ano_fabricacao integer CHECK (ano_fabricacao BETWEEN 1 AND 9999);
ALTER TABLE equipamento ADD COLUMN codigo_interno varchar(160)
  CHECK (codigo_interno IS NULL OR (codigo_interno <> '' AND codigo_interno = btrim(codigo_interno)));
