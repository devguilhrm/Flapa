-- Preferências nascem somente na primeira gravação. Legado conserva avisos e leitura.
CREATE TABLE preferencia_notificacao (
  usuario_id uuid PRIMARY KEY REFERENCES usuario(id),
  avisos_sistema boolean NOT NULL,
  resumo_inspecoes boolean NOT NULL,
  versao bigint NOT NULL CHECK(versao>0),
  atualizada_em timestamptz NOT NULL
);
ALTER TABLE notificacao
  ADD COLUMN frente_trabalho_id uuid REFERENCES frente_trabalho(id),
  ADD COLUMN nao_conformidade_id uuid REFERENCES nao_conformidade(id),
  ADD COLUMN revisao_id uuid REFERENCES revisao_ordem_servico(id),
  ADD COLUMN criticidade varchar(20) NOT NULL DEFAULT 'INFO' CHECK(criticidade IN ('INFO','LOW','MEDIUM','HIGH','CRITICAL')),
  ADD COLUMN agregado_id uuid,
  ADD COLUMN versao_agregado bigint CHECK(versao_agregado>0),
  ADD COLUMN ocorrido_em timestamptz;
UPDATE notificacao n SET frente_trabalho_id=coalesce(
  (SELECT o.frente_trabalho_id FROM ordem_servico o WHERE o.id=n.ordem_servico_id),
  (SELECT a.frente_trabalho_id FROM agendamento_ordem_servico a WHERE a.id=n.agendamento_id));
ALTER TABLE notificacao ALTER COLUMN frente_trabalho_id SET NOT NULL;
-- O instante histórico do evento não pode ser reconstruído para avisos legados.
ALTER TABLE evento_processado ADD COLUMN conteudo_sha256 char(64);
CREATE FUNCTION preservar_notificacao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Histórico de avisos preservado'; END IF;
  IF (to_jsonb(NEW)-'lida_em') IS DISTINCT FROM (to_jsonb(OLD)-'lida_em')
    OR (OLD.lida_em IS NOT NULL AND NEW.lida_em IS DISTINCT FROM OLD.lida_em) THEN
    RAISE EXCEPTION 'Aviso preservado; somente primeira leitura pode ser registrada';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER notificacao_preservada BEFORE UPDATE OR DELETE ON notificacao FOR EACH ROW EXECUTE FUNCTION preservar_notificacao();
