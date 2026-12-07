-- Preserva o payload recebido para resolução explícita de conflito e replay.
-- Legado V1–V9 só tem hash: não é possível reconstruir bytes ou dependência.
-- NULL identifica esses registros; novas escritas são validadas pelo trigger.
ALTER TABLE operacao_sincronizacao ADD COLUMN conteudo text;
ALTER TABLE operacao_sincronizacao ADD COLUMN dependencia_id uuid;
COMMENT ON COLUMN operacao_sincronizacao.conteudo IS
 'Payload canônico recebido; NULL identifica recibo legado sem conteúdo recuperável';
COMMENT ON COLUMN operacao_sincronizacao.dependencia_id IS
 'Dependência do envelope v1; NULL representa ausência ou recibo legado';

CREATE FUNCTION validar_conteudo_operacao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.conteudo IS NULL THEN
   RAISE EXCEPTION 'Nova operacao exige conteudo preservado' USING ERRCODE='23514';
 END IF;
 IF NEW.dependencia_id=NEW.id OR (NEW.dependencia_id IS NOT NULL AND NOT EXISTS (
   SELECT 1 FROM operacao_sincronizacao o WHERE o.dispositivo_id=NEW.dispositivo_id
     AND o.id=NEW.dependencia_id AND o.situacao='APPLIED')) THEN
   RAISE EXCEPTION 'Dependencia nao aplicada no dispositivo' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER operacao_conteudo_valido BEFORE INSERT ON operacao_sincronizacao
 FOR EACH ROW EXECUTE FUNCTION validar_conteudo_operacao();
-- Resultado terminal e identidade não mudam depois de um ACK persistido.
CREATE TRIGGER operacao_sincronizacao_imutavel BEFORE UPDATE OR DELETE ON operacao_sincronizacao
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
