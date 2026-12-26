-- Decisões novas apenas; equipamentos legados permanecem sem decisão registrada.
-- O snapshot é prova temporal imutável (versão de formato 1), conferida contra a origem no INSERT.
CREATE TABLE liberacao_equipamento (
  id uuid PRIMARY KEY,
  equipamento_id uuid NOT NULL REFERENCES equipamento(id),
  revisao_id uuid NOT NULL REFERENCES revisao_ordem_servico(id),
  ator_id uuid NOT NULL REFERENCES usuario(id),
  frente_trabalho_id uuid NOT NULL REFERENCES frente_trabalho(id),
  versao_equipamento bigint NOT NULL CHECK(versao_equipamento>1),
  liberado boolean NOT NULL,
  motivo text NOT NULL CHECK(length(trim(motivo)) BETWEEN 1 AND 4000),
  decidido_em timestamptz NOT NULL,
  substitui_id uuid REFERENCES liberacao_equipamento(id),
  base_impedimentos jsonb NOT NULL CHECK(jsonb_typeof(base_impedimentos)='object'),
  UNIQUE(equipamento_id,versao_equipamento),
  FOREIGN KEY(equipamento_id,versao_equipamento) REFERENCES historico_equipamento(equipamento_id,versao)
);
CREATE TRIGGER liberacao_preservada BEFORE UPDATE OR DELETE ON liberacao_equipamento
  FOR EACH ROW EXECUTE FUNCTION preservar_documento();

CREATE FUNCTION validar_liberacao_equipamento() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE current_version bigint; current_active boolean; current_front uuid;
  known_facts jsonb; active_impediment boolean; previous_id uuid;
BEGIN
  SELECT e.versao,e.ativo INTO current_version,current_active FROM equipamento e WHERE e.id=NEW.equipamento_id FOR UPDATE;
  IF current_version IS DISTINCT FROM NEW.versao_equipamento OR NOT current_active THEN
    RAISE EXCEPTION 'Versão/atividade de equipamento incompatível' USING ERRCODE='23514';
  END IF;
  SELECT frente_trabalho_id INTO current_front FROM lotacao_equipamento
    WHERE equipamento_id=NEW.equipamento_id AND fim IS NULL;
  IF current_front IS DISTINCT FROM NEW.frente_trabalho_id OR NOT EXISTS(
      SELECT 1 FROM usuario_frente f JOIN usuario u ON u.id=f.usuario_id
      WHERE u.id=NEW.ator_id AND u.ativo AND f.frente_trabalho_id=current_front) THEN
    RAISE EXCEPTION 'Ator/frente incompatíveis com a decisão' USING ERRCODE='23514';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM revisao_ordem_servico r JOIN ordem_servico o ON o.id=r.ordem_servico_id
      WHERE r.id=NEW.revisao_id AND o.equipamento_id=NEW.equipamento_id AND r.situacao='SEALED'
      AND o.situacao<>'CANCELLED' AND NOT EXISTS(SELECT 1 FROM revisao_ordem_servico newer
        WHERE newer.ordem_servico_id=o.id AND newer.numero>r.numero)) THEN
    RAISE EXCEPTION 'Fundamento da decisão não é revisão corrente selada' USING ERRCODE='23514';
  END IF;
  SELECT coalesce(jsonb_object_agg(n.id::text,to_jsonb(n.versao)),'{}'::jsonb),
      coalesce(bool_or(n.situacao NOT IN ('COMPLETED','CANCELLED')),false)
    INTO known_facts,active_impediment
    FROM nao_conformidade n JOIN resposta_ordem_servico a ON a.id=n.resposta_origem_id
    JOIN revisao_ordem_servico r ON r.id=a.revisao_id JOIN ordem_servico o ON o.id=r.ordem_servico_id
    WHERE o.equipamento_id=NEW.equipamento_id AND n.criticidade IN ('HIGH','CRITICAL');
  IF NEW.liberado AND active_impediment THEN
    RAISE EXCEPTION 'NC alta/crítica ativa impede liberar' USING ERRCODE='23514';
  END IF;
  IF NEW.base_impedimentos IS DISTINCT FROM jsonb_build_object('version',1,'facts',known_facts) THEN
    RAISE EXCEPTION 'Snapshot de impedimentos divergente da origem' USING ERRCODE='23514';
  END IF;
  SELECT id INTO previous_id FROM liberacao_equipamento WHERE equipamento_id=NEW.equipamento_id
    ORDER BY versao_equipamento DESC LIMIT 1;
  IF previous_id IS DISTINCT FROM NEW.substitui_id THEN
    RAISE EXCEPTION 'Vínculo de substituição divergente' USING ERRCODE='23514';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM historico_equipamento h WHERE h.equipamento_id=NEW.equipamento_id
      AND h.versao=NEW.versao_equipamento AND h.ator_id=NEW.ator_id AND h.acao='RELEASE_DECIDED'
      AND h.motivo=NEW.motivo AND h.ocorrido_em=NEW.decidido_em) THEN
    RAISE EXCEPTION 'Decisão sem auditoria correspondente' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER liberar_com_fundamento BEFORE INSERT ON liberacao_equipamento
  FOR EACH ROW EXECUTE FUNCTION validar_liberacao_equipamento();
