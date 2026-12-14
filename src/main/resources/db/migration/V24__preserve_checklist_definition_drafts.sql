-- Edição privada por autor, separada das tabelas normalizadas e imutáveis de publicação.
-- Cada JSONB é um snapshot temporal da árvore ainda incompleta. Não há dados a migrar/backfill.
CREATE TABLE rascunho_modelo_checklist (
 id uuid PRIMARY KEY,
 autor_id uuid NOT NULL REFERENCES usuario(id)
);
CREATE INDEX rascunho_checklist_por_autor ON rascunho_modelo_checklist(autor_id,id);
CREATE TABLE versao_rascunho_checklist (
 rascunho_id uuid NOT NULL REFERENCES rascunho_modelo_checklist(id),
 numero bigint NOT NULL CHECK(numero>0),
 definicao jsonb NOT NULL CHECK(jsonb_typeof(definicao)='object'),
 salva_em timestamptz NOT NULL,
 PRIMARY KEY(rascunho_id,numero)
);
CREATE TRIGGER versao_rascunho_preservada BEFORE UPDATE OR DELETE ON versao_rascunho_checklist
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
CREATE FUNCTION validar_versao_rascunho_checklist() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE current_version bigint;
BEGIN
 PERFORM id FROM rascunho_modelo_checklist WHERE id=NEW.rascunho_id FOR UPDATE;
 SELECT coalesce(max(numero),0) INTO current_version FROM versao_rascunho_checklist WHERE rascunho_id=NEW.rascunho_id;
 IF NEW.numero<>current_version+1 THEN RAISE EXCEPTION 'Versão de rascunho desatualizada' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT 1 FROM versao_checklist WHERE id=(NEW.definicao->>'versionId')::uuid)
 OR EXISTS(SELECT 1 FROM versao_rascunho_checklist r JOIN versao_checklist p ON p.id=(r.definicao->>'versionId')::uuid
     WHERE r.rascunho_id=NEW.rascunho_id) THEN
   RAISE EXCEPTION 'Definição já publicada' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER rascunho_checklist_integridade BEFORE INSERT ON versao_rascunho_checklist
 FOR EACH ROW EXECUTE FUNCTION validar_versao_rascunho_checklist();
