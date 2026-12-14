-- Cada linha conserva o comando recebido. A versão maior é o conteúdo vigente na revisão.
-- Não há backfill: ausência de preparo/leitura histórica não é convertida em zero.
CREATE TABLE preparacao_revisao (
 id uuid PRIMARY KEY,
 revisao_id uuid NOT NULL REFERENCES revisao_ordem_servico(id),
 ator_id uuid NOT NULL REFERENCES usuario(id),
 versao_base bigint NOT NULL CHECK(versao_base>0),
 local_execucao varchar(200) NOT NULL,
 operador varchar(200) NOT NULL,
 observacao varchar(4000) NOT NULL,
 -- NUMERIC sem typmod evita arredondamento silencioso antes do CHECK de precisão.
 horimetro numeric CHECK(horimetro>=0 AND horimetro<10000000000000000 AND horimetro=round(horimetro,2)),
 quilometragem numeric CHECK(quilometragem>=0 AND quilometragem<1000000000000000000 AND quilometragem=trunc(quilometragem)),
 observada_em timestamptz,
 recebida_em timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(revisao_id,versao_base),
 CHECK((horimetro IS NULL AND quilometragem IS NULL) OR observada_em IS NOT NULL)
);
CREATE INDEX ordem_por_equipamento ON ordem_servico(equipamento_id);
CREATE TRIGGER preparacao_preservada BEFORE UPDATE OR DELETE ON preparacao_revisao
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();

CREATE FUNCTION validar_preparacao_revisao() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE order_id uuid; equipment_id uuid; state text; current_version bigint;
BEGIN
 SELECT r.ordem_servico_id,o.equipamento_id INTO order_id,equipment_id
 FROM revisao_ordem_servico r JOIN ordem_servico o ON o.id=r.ordem_servico_id WHERE r.id=NEW.revisao_id;
 -- Ordem global compartilhada com a aplicação: equipamento, ordem, revisão.
 PERFORM id FROM equipamento WHERE id=equipment_id FOR UPDATE;
 SELECT situacao INTO state FROM ordem_servico WHERE id=order_id FOR UPDATE;
 IF state='CANCELLED' THEN RAISE EXCEPTION 'Ordem cancelada' USING ERRCODE='23514'; END IF;
 SELECT situacao,versao INTO state,current_version FROM revisao_ordem_servico WHERE id=NEW.revisao_id FOR UPDATE;
 IF state IS DISTINCT FROM 'DRAFT' OR current_version IS DISTINCT FROM NEW.versao_base THEN
  RAISE EXCEPTION 'Preparo exige rascunho e versao corrente' USING ERRCODE='23514';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM usuario WHERE id=NEW.ator_id AND ativo) THEN
  RAISE EXCEPTION 'Ator inativo' USING ERRCODE='23514';
 END IF;
 IF EXISTS(
  SELECT 1 FROM (
   SELECT p.* FROM preparacao_revisao p
   JOIN revisao_ordem_servico r ON r.id=p.revisao_id JOIN ordem_servico o ON o.id=r.ordem_servico_id
   WHERE o.equipamento_id=equipment_id AND r.id=CASE WHEN o.id=order_id THEN NEW.revisao_id ELSE (
    SELECT candidate.id FROM revisao_ordem_servico candidate WHERE candidate.ordem_servico_id=o.id
     AND EXISTS(SELECT 1 FROM preparacao_revisao recorded WHERE recorded.revisao_id=candidate.id)
    ORDER BY candidate.numero DESC LIMIT 1) END
  ) other WHERE
   (other.observada_em<=NEW.observada_em AND
    (other.horimetro>NEW.horimetro OR other.quilometragem>NEW.quilometragem)) OR
   (other.observada_em>NEW.observada_em AND
    (other.horimetro<NEW.horimetro OR other.quilometragem<NEW.quilometragem))
 ) THEN RAISE EXCEPTION 'Leitura regressiva entre eventos' USING ERRCODE='23514'; END IF;
 NEW.recebida_em := clock_timestamp();
 UPDATE revisao_ordem_servico SET versao=versao+1 WHERE id=NEW.revisao_id;
 INSERT INTO auditoria(id,ator_id,ordem_servico_id,acao,versao_agregado,ocorrido_em)
 VALUES(gen_random_uuid(),NEW.ator_id,order_id,'InspectionPreparationRecorded',current_version+1,NEW.recebida_em);
 RETURN NEW;
END $$;
CREATE TRIGGER preparacao_integridade BEFORE INSERT ON preparacao_revisao
 FOR EACH ROW EXECUTE FUNCTION validar_preparacao_revisao();
