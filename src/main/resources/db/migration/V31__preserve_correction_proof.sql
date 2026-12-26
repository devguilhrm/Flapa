-- Justificativa temporal por tentativa. Legado permanece sem comprovação inventada.
ALTER TABLE ciclo_tratamento ADD COLUMN justificativa_sem_evidencia text
  CHECK (justificativa_sem_evidencia IS NULL OR length(justificativa_sem_evidencia)<=4000);

CREATE TABLE evidencia_correcao (
  id uuid PRIMARY KEY,
  ciclo_tratamento_id uuid NOT NULL REFERENCES ciclo_tratamento(id),
  enviada_por_id uuid NOT NULL REFERENCES usuario(id),
  nome varchar(255) NOT NULL CHECK(length(trim(nome))>0),
  tipo_conteudo varchar(20) NOT NULL CHECK(tipo_conteudo IN ('image/png','image/jpeg')),
  sha256 char(64) NOT NULL,
  conteudo bytea NOT NULL CHECK(octet_length(conteudo)>0 AND octet_length(conteudo)<=10485760),
  recebida_em timestamptz NOT NULL,
  CHECK(sha256=encode(sha256(conteudo),'hex'))
);
CREATE INDEX evidencia_correcao_por_ciclo ON evidencia_correcao(ciclo_tratamento_id);

CREATE FUNCTION proteger_material_correcao() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE cycle_id uuid;
BEGIN
  cycle_id := CASE WHEN TG_OP='DELETE' THEN OLD.ciclo_tratamento_id ELSE NEW.ciclo_tratamento_id END;
  IF EXISTS(SELECT 1 FROM ciclo_tratamento WHERE id=cycle_id AND submetido_em IS NOT NULL)
    OR (TG_OP='UPDATE' AND EXISTS(SELECT 1 FROM ciclo_tratamento WHERE id=OLD.ciclo_tratamento_id AND submetido_em IS NOT NULL)) THEN
    RAISE EXCEPTION 'Material de ciclo submetido preservado' USING ERRCODE='23514';
  END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
-- V9 já protege UPDATE/DELETE das ações; aqui se impede anexar ação após submissão.
CREATE TRIGGER congelar_acao_corretiva BEFORE INSERT ON acao_corretiva
  FOR EACH ROW EXECUTE FUNCTION proteger_material_correcao();
CREATE TRIGGER congelar_evidencia_correcao BEFORE INSERT OR UPDATE OR DELETE ON evidencia_correcao
  FOR EACH ROW EXECUTE FUNCTION proteger_material_correcao();

CREATE FUNCTION proteger_submissao_correcao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='INSERT' AND NEW.submetido_em IS NOT NULL THEN
    RAISE EXCEPTION 'Crie a tentativa e sua ação antes de submeter' USING ERRCODE='23514';
  END IF;
  IF TG_OP='UPDATE' AND OLD.submetido_em IS NULL AND NEW.submetido_em IS NOT NULL
      AND NOT EXISTS(SELECT 1 FROM acao_corretiva WHERE ciclo_tratamento_id=NEW.id) THEN
    RAISE EXCEPTION 'Submissão exige ação corretiva' USING ERRCODE='23514';
  END IF;
  IF OLD.submetido_em IS NOT NULL THEN
    IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Tentativa submetida preservada' USING ERRCODE='23514'; END IF;
    IF OLD.encerrado_em IS NOT NULL AND NEW.encerrado_em IS DISTINCT FROM OLD.encerrado_em THEN
      RAISE EXCEPTION 'Encerramento da tentativa preservado' USING ERRCODE='23514';
    END IF;
    IF (NEW.id,NEW.nao_conformidade_id,NEW.numero,NEW.iniciado_em,NEW.submetido_em,NEW.justificativa_sem_evidencia)
      IS DISTINCT FROM (OLD.id,OLD.nao_conformidade_id,OLD.numero,OLD.iniciado_em,OLD.submetido_em,OLD.justificativa_sem_evidencia) THEN
      RAISE EXCEPTION 'Conteúdo da tentativa submetida preservado' USING ERRCODE='23514';
    END IF;
  ELSIF TG_OP='UPDATE' AND NEW.submetido_em IS NOT NULL AND EXISTS(
      SELECT 1 FROM nao_conformidade WHERE id=NEW.nao_conformidade_id AND criticidade IN ('HIGH','CRITICAL'))
      AND NOT EXISTS(SELECT 1 FROM evidencia_correcao WHERE ciclo_tratamento_id=NEW.id)
      AND coalesce(length(trim(NEW.justificativa_sem_evidencia)),0)=0 THEN
    RAISE EXCEPTION 'Correção alta/crítica exige foto ou justificativa' USING ERRCODE='23514';
  END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER congelar_submissao_correcao BEFORE INSERT OR UPDATE OR DELETE ON ciclo_tratamento
  FOR EACH ROW EXECUTE FUNCTION proteger_submissao_correcao();
