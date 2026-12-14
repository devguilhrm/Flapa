-- Autoria é um fato da publicação, separado da definição imutável.
-- Versões históricas sem registro permanecem sem autoria conhecida; não há backfill inventado.
CREATE TABLE publicacao_checklist (
 versao_id uuid PRIMARY KEY REFERENCES versao_checklist(id),
 autor_id uuid NOT NULL REFERENCES usuario(id),
 publicada_em timestamptz NOT NULL
);
CREATE TRIGGER publicacao_checklist_preservada BEFORE UPDATE OR DELETE ON publicacao_checklist
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
