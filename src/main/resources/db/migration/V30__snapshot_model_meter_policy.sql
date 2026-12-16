-- Sem backfill: NULL preserva o legado não configurado e todos os manifestos antigos.
CREATE TABLE politica_medidor_modelo (
 id uuid PRIMARY KEY,
 modelo_id uuid NOT NULL REFERENCES modelo_equipamento(id),
 versao bigint NOT NULL CHECK(versao>0),
 horimetro text NOT NULL CHECK(horimetro IN ('NOT_APPLICABLE','OPTIONAL','REQUIRED')),
 hodometro text NOT NULL CHECK(hodometro IN ('NOT_APPLICABLE','OPTIONAL','REQUIRED')),
 motivo varchar(4000) NOT NULL CHECK(length(btrim(motivo))>0),
 ator_id uuid NOT NULL REFERENCES usuario(id),
 recebida_em timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(modelo_id,versao)
);
CREATE TRIGGER politica_medidor_preservada BEFORE UPDATE OR DELETE ON politica_medidor_modelo
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
CREATE FUNCTION validar_politica_medidor() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 PERFORM id FROM modelo_equipamento WHERE id=NEW.modelo_id FOR UPDATE;
 IF NEW.versao<>(SELECT coalesce(max(versao),0)+1 FROM politica_medidor_modelo WHERE modelo_id=NEW.modelo_id)
 OR NOT EXISTS(SELECT 1 FROM usuario u JOIN usuario_perfil_operacional p ON p.usuario_id=u.id
   WHERE u.id=NEW.ator_id AND u.ativo AND p.perfil='administrador') THEN
  RAISE EXCEPTION 'Politica exige gestor e versao corrente' USING ERRCODE='23514';
 END IF;
 NEW.recebida_em:=clock_timestamp();
 RETURN NEW;
END $$;
CREATE TRIGGER politica_medidor_integridade BEFORE INSERT ON politica_medidor_modelo
 FOR EACH ROW EXECUTE FUNCTION validar_politica_medidor();
ALTER TABLE revisao_ordem_servico ADD COLUMN politica_medidor_id uuid REFERENCES politica_medidor_modelo(id);
-- Contrato de leitura do catálogo: escrita do snapshot pertence à revisão.
CREATE FUNCTION fixar_politica_medidor_revisao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='UPDATE' THEN
  IF NEW.politica_medidor_id IS DISTINCT FROM OLD.politica_medidor_id THEN
   RAISE EXCEPTION 'Configuracao preservada na revisao' USING ERRCODE='23514';
  END IF;
 ELSIF NEW.revisao_origem_id IS NOT NULL THEN
  SELECT politica_medidor_id INTO NEW.politica_medidor_id FROM revisao_ordem_servico WHERE id=NEW.revisao_origem_id;
 ELSE
  SELECT p.id INTO NEW.politica_medidor_id FROM politica_medidor_modelo p
   JOIN equipamento e ON e.modelo_id=p.modelo_id JOIN ordem_servico o ON o.equipamento_id=e.id
   WHERE o.id=NEW.ordem_servico_id ORDER BY p.versao DESC LIMIT 1;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER revisao_politica_preservada BEFORE INSERT OR UPDATE ON revisao_ordem_servico
 FOR EACH ROW EXECUTE FUNCTION fixar_politica_medidor_revisao();
CREATE FUNCTION validar_leitura_aplicavel() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE policy record;
BEGIN
 SELECT p.* INTO policy FROM politica_medidor_modelo p JOIN revisao_ordem_servico r ON r.politica_medidor_id=p.id WHERE r.id=NEW.revisao_id;
 IF (policy.horimetro='NOT_APPLICABLE' AND NEW.horimetro IS NOT NULL)
 OR (policy.hodometro='NOT_APPLICABLE' AND NEW.quilometragem IS NOT NULL) THEN
  RAISE EXCEPTION 'Medidor nao aplicavel' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER preparacao_aplicabilidade BEFORE INSERT ON preparacao_revisao
 FOR EACH ROW EXECUTE FUNCTION validar_leitura_aplicavel();
CREATE FUNCTION validar_medidores_selagem() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE policy record; prepared record;
BEGIN
 IF NEW.situacao='SEALED' AND OLD.situacao='DRAFT' THEN
  SELECT * INTO policy FROM politica_medidor_modelo WHERE id=NEW.politica_medidor_id;
  WITH RECURSIVE lineage AS (
   SELECT id,revisao_origem_id,0 AS depth FROM revisao_ordem_servico WHERE id=NEW.id
   UNION ALL SELECT r.id,r.revisao_origem_id,l.depth+1 FROM revisao_ordem_servico r JOIN lineage l ON r.id=l.revisao_origem_id
  ) SELECT p.* INTO prepared FROM preparacao_revisao p JOIN lineage l ON l.id=p.revisao_id ORDER BY l.depth,p.versao_base DESC LIMIT 1;
  IF (policy.horimetro='REQUIRED' AND prepared.horimetro IS NULL)
  OR (policy.hodometro='REQUIRED' AND prepared.quilometragem IS NULL) THEN
   RAISE EXCEPTION 'Leitura obrigatoria ausente' USING ERRCODE='23514';
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER revisao_medidores_selagem BEFORE UPDATE ON revisao_ordem_servico
 FOR EACH ROW EXECUTE FUNCTION validar_medidores_selagem();
