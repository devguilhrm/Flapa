ALTER TABLE revisao_ordem_servico ADD COLUMN selada_por_id uuid REFERENCES usuario(id);
COMMENT ON COLUMN revisao_ordem_servico.selada_por_id IS 'Autor da selagem; NULL representa legado sem identidade registrada';
CREATE TRIGGER acao_corretiva_imutavel BEFORE UPDATE OR DELETE ON acao_corretiva
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
CREATE TRIGGER validacao_correcao_imutavel BEFORE UPDATE OR DELETE ON validacao_correcao
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
CREATE TRIGGER historico_nao_conformidade_imutavel BEFORE UPDATE OR DELETE ON historico_nao_conformidade
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
CREATE TRIGGER auditoria_imutavel BEFORE UPDATE OR DELETE ON auditoria
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
CREATE FUNCTION validar_verificador() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 PERFORM id FROM ciclo_tratamento WHERE id=NEW.ciclo_tratamento_id AND encerrado_em IS NULL AND submetido_em IS NOT NULL FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Ciclo nao aguarda verificacao'; END IF;
 IF EXISTS(SELECT 1 FROM acao_corretiva WHERE ciclo_tratamento_id=NEW.ciclo_tratamento_id AND executada_por_id=NEW.validador_id) THEN
  RAISE EXCEPTION 'Executor nao pode verificar sua propria correcao';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER verificador_independente BEFORE INSERT ON validacao_correcao FOR EACH ROW EXECUTE FUNCTION validar_verificador();
