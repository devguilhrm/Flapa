-- Retirada lógica; os bytes e hashes anteriores não são alterados nem removidos.
-- Não há backfill: toda evidência anterior permanece ativa até comando explícito.
CREATE TABLE evidencia_removida (
 evidencia_id uuid PRIMARY KEY REFERENCES evidencia_resposta(id),
 ator_id uuid NOT NULL REFERENCES usuario(id),
 versao_base bigint NOT NULL CHECK(versao_base>0),
 motivo text NOT NULL CHECK(length(trim(motivo)) BETWEEN 1 AND 4000),
 removida_em timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER retirada_evidencia_preservada BEFORE UPDATE OR DELETE ON evidencia_removida
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();

CREATE FUNCTION retirar_evidencia_rascunho() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE revision_id uuid; order_id uuid; state text; current_version bigint;
BEGIN
 SELECT r.id,r.ordem_servico_id INTO revision_id,order_id
 FROM evidencia_resposta e JOIN resposta_ordem_servico a ON a.id=e.resposta_id
 JOIN revisao_ordem_servico r ON r.id=a.revisao_id WHERE e.id=NEW.evidencia_id;
 -- A mesma ordem de locks dos comandos de revisão: ordem antes da revisão.
 PERFORM id FROM ordem_servico WHERE id=order_id FOR UPDATE;
 SELECT situacao,versao INTO state,current_version FROM revisao_ordem_servico
 WHERE id=revision_id FOR UPDATE;
 IF state IS DISTINCT FROM 'DRAFT' OR current_version IS DISTINCT FROM NEW.versao_base THEN
  RAISE EXCEPTION 'Retirada exige rascunho e versao corrente' USING ERRCODE='23514';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM usuario WHERE id=NEW.ator_id AND ativo) THEN
  RAISE EXCEPTION 'Ator inativo' USING ERRCODE='23514';
 END IF;
 UPDATE revisao_ordem_servico SET versao=versao+1 WHERE id=revision_id;
 INSERT INTO auditoria(id,ator_id,ordem_servico_id,acao,versao_agregado,ocorrido_em)
 VALUES(gen_random_uuid(),NEW.ator_id,order_id,'EvidenceRemoved:'||NEW.evidencia_id,
        current_version+1,NEW.removida_em);
 RETURN NEW;
END $$;
CREATE TRIGGER evidencia_retirada_integridade BEFORE INSERT ON evidencia_removida
 FOR EACH ROW EXECUTE FUNCTION retirar_evidencia_rascunho();
