-- Evolução aditiva. Histórico existente conserva motivo ausente e bytes selados.
ALTER TABLE preparacao_revisao ADD COLUMN motivo_correcao varchar(4000);
ALTER TABLE preparacao_revisao ADD CONSTRAINT preparacao_motivo_nao_vazio
 CHECK (motivo_correcao IS NULL OR length(btrim(motivo_correcao)) > 0);

CREATE FUNCTION validar_decisao_correcao_leitura() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE source_id uuid; baseline record; equipment_id uuid;
BEGIN
 SELECT o.equipamento_id INTO equipment_id
 FROM revisao_ordem_servico r JOIN ordem_servico o ON o.id=r.ordem_servico_id
 WHERE r.id=NEW.revisao_id;
 PERFORM id FROM equipamento WHERE id=equipment_id FOR UPDATE;
 SELECT revisao_origem_id INTO source_id FROM revisao_ordem_servico WHERE id=NEW.revisao_id;
 IF source_id IS NULL THEN RETURN NEW; END IF;
 WITH RECURSIVE lineage AS (
  SELECT id,revisao_origem_id,0 AS depth FROM revisao_ordem_servico WHERE id=source_id
  UNION ALL SELECT r.id,r.revisao_origem_id,l.depth+1
   FROM revisao_ordem_servico r JOIN lineage l ON r.id=l.revisao_origem_id
 )
 SELECT p.horimetro,p.quilometragem,p.observada_em INTO baseline
 FROM preparacao_revisao p JOIN lineage l ON l.id=p.revisao_id
 ORDER BY l.depth,p.versao_base DESC LIMIT 1;
 IF NEW.horimetro IS DISTINCT FROM baseline.horimetro
 OR NEW.quilometragem IS DISTINCT FROM baseline.quilometragem
 OR NEW.observada_em IS DISTINCT FROM baseline.observada_em THEN
  IF NEW.motivo_correcao IS NULL OR length(btrim(NEW.motivo_correcao))=0
   OR NOT EXISTS(SELECT 1 FROM usuario_perfil_operacional p JOIN usuario u ON u.id=p.usuario_id
    WHERE p.usuario_id=NEW.ator_id AND p.perfil='administrador' AND u.ativo)
  THEN RAISE EXCEPTION 'Correcao de leitura selada exige decisao de gestor com motivo'
   USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER preparacao_correcao_autorizada BEFORE INSERT ON preparacao_revisao
 FOR EACH ROW EXECUTE FUNCTION validar_decisao_correcao_leitura();
