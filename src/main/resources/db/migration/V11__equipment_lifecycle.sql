-- Versão inicial 1 para ativos legados; lotação histórica permanece intacta.
ALTER TABLE equipamento ADD COLUMN versao bigint NOT NULL DEFAULT 1 CHECK(versao>0);
CREATE TABLE historico_equipamento (
 id uuid PRIMARY KEY, equipamento_id uuid NOT NULL REFERENCES equipamento(id),
 ator_id uuid NOT NULL REFERENCES usuario(id), acao varchar(30) NOT NULL,
 motivo text, versao bigint NOT NULL, ocorrido_em timestamptz NOT NULL,
 UNIQUE(equipamento_id,versao)
);
CREATE TRIGGER historico_equipamento_imutavel BEFORE UPDATE OR DELETE ON historico_equipamento
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
-- A normalização de novos valores é feita no domínio; duplicidade legada não é apagada.
-- Falhar a migration exige reconciliação explícita caso existam frotas equivalentes.
CREATE UNIQUE INDEX equipamento_frota_normalizada ON equipamento(upper(btrim(frota)));
-- NULL identifica publicações anteriores sem comando recuperável; não fabricar backfill.
ALTER TABLE versao_checklist ADD COLUMN comando_publicacao text;
