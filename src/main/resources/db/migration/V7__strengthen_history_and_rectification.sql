ALTER TABLE ordem_servico ADD CONSTRAINT cancelamento_completo CHECK
 (situacao<>'CANCELLED' OR (cancelada_em IS NOT NULL AND motivo_cancelamento IS NOT NULL));

CREATE FUNCTION validar_lotacao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 PERFORM id FROM equipamento WHERE id=NEW.equipamento_id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM lotacao_equipamento l WHERE l.equipamento_id=NEW.equipamento_id AND l.id<>NEW.id
   AND tstzrange(l.inicio,l.fim,'[)') && tstzrange(NEW.inicio,NEW.fim,'[)')) THEN
   RAISE EXCEPTION 'Lotacoes sobrepostas' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER lotacao_sem_sobreposicao BEFORE INSERT OR UPDATE ON lotacao_equipamento
 FOR EACH ROW EXECUTE FUNCTION validar_lotacao();

CREATE FUNCTION validar_nova_versao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.situacao<>'DRAFT' THEN RAISE EXCEPTION 'Versao deve iniciar como rascunho'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER nova_versao_rascunho BEFORE INSERT ON versao_checklist FOR EACH ROW EXECUTE FUNCTION validar_nova_versao();

CREATE FUNCTION validar_confirmacao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM revisao_ordem_servico WHERE id=NEW.revisao_id AND situacao='SEALED' AND sha256=NEW.hash_conteudo) THEN
   RAISE EXCEPTION 'Hash nao corresponde a revisao selada';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER confirmacao_hash BEFORE INSERT ON confirmacao_manifesto FOR EACH ROW EXECUTE FUNCTION validar_confirmacao();

ALTER TABLE revisao_ordem_servico ADD COLUMN revisao_origem_id uuid REFERENCES revisao_ordem_servico(id);
ALTER TABLE revisao_ordem_servico ADD COLUMN motivo_retificacao text;
ALTER TABLE revisao_ordem_servico ADD CONSTRAINT retificacao_identificada CHECK
 ((revisao_origem_id IS NULL AND motivo_retificacao IS NULL) OR
 (revisao_origem_id IS NOT NULL AND motivo_retificacao IS NOT NULL AND length(trim(motivo_retificacao))>0));
CREATE TABLE nao_conformidade_revisao (
 nao_conformidade_id uuid NOT NULL REFERENCES nao_conformidade(id),
 resposta_id uuid NOT NULL REFERENCES resposta_ordem_servico(id),
 PRIMARY KEY(nao_conformidade_id,resposta_id)
);
INSERT INTO nao_conformidade_revisao SELECT id,resposta_origem_id FROM nao_conformidade;
CREATE TRIGGER vinculo_nao_conformidade_imutavel BEFORE UPDATE OR DELETE ON nao_conformidade_revisao
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
