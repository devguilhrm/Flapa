-- Identificadores não conhecidos no legado permanecem NULL; não fabricar backfill.
-- Unicidades incluem equipamentos baixados: placa/série/QR não podem ser reutilizados.
ALTER TABLE equipamento ADD COLUMN patrimonio varchar(160);
ALTER TABLE equipamento ADD COLUMN placa varchar(20);
ALTER TABLE equipamento ADD COLUMN numero_serie varchar(160);
ALTER TABLE equipamento ADD COLUMN qr_token varchar(255);
ALTER TABLE equipamento ADD CONSTRAINT equipamento_placa_normalizada
    CHECK (placa IS NULL OR placa ~ '^[A-Z0-9]{1,20}$');
ALTER TABLE equipamento ADD CONSTRAINT equipamento_serie_normalizada
    CHECK (numero_serie IS NULL OR (numero_serie <> '' AND numero_serie = upper(btrim(numero_serie))));
ALTER TABLE equipamento ADD CONSTRAINT equipamento_qr_normalizado
    CHECK (qr_token IS NULL OR (qr_token <> '' AND qr_token = btrim(qr_token)));
CREATE UNIQUE INDEX equipamento_placa_unica ON equipamento(placa) WHERE placa IS NOT NULL;
CREATE UNIQUE INDEX equipamento_serie_unica ON equipamento(numero_serie) WHERE numero_serie IS NOT NULL;
CREATE UNIQUE INDEX equipamento_qr_unico ON equipamento(qr_token) WHERE qr_token IS NOT NULL;
