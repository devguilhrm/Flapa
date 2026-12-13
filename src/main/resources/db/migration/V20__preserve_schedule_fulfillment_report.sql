-- Atendimentos legados permanecem sem documento conhecido; não atribuir PDF por
-- proximidade temporal. Novos atendimentos exigem conclusão e PDF da revisão atual.
ALTER TABLE agendamento_ordem_servico
    ADD COLUMN relatorio_id uuid REFERENCES relatorio_ordem_servico(id),
    ADD CONSTRAINT agenda_documento_atendido CHECK (relatorio_id IS NULL OR situacao='FULFILLED');

CREATE OR REPLACE FUNCTION validar_agendamento() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 PERFORM id FROM equipamento WHERE id=NEW.equipamento_id FOR UPDATE;
 IF NEW.situacao<>'CANCELLED' AND EXISTS(SELECT 1 FROM agendamento_ordem_servico a
  WHERE a.equipamento_id=NEW.equipamento_id AND a.id<>NEW.id AND a.situacao<>'CANCELLED'
  AND tstzrange(a.inicio_previsto,a.fim_previsto,'[)') && tstzrange(NEW.inicio_previsto,NEW.fim_previsto,'[)')) THEN
  RAISE EXCEPTION 'Reserva sobreposta' USING ERRCODE='23514';
 END IF;
 -- Um atendimento preserva os IDs do fato e do documento, inclusive após retificação.
 IF TG_OP='UPDATE' AND OLD.situacao='FULFILLED' THEN
  IF NEW IS DISTINCT FROM OLD THEN
   RAISE EXCEPTION 'Atendimento historico imutavel' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
 END IF;
 IF NEW.situacao='FULFILLED' THEN
  PERFORM id FROM ordem_servico WHERE id=NEW.ordem_servico_id FOR UPDATE;
  IF NEW.relatorio_id IS NULL OR NOT EXISTS(
   SELECT 1 FROM ordem_servico o
   JOIN revisao_ordem_servico r ON r.id=(SELECT id FROM revisao_ordem_servico
      WHERE ordem_servico_id=o.id ORDER BY numero DESC LIMIT 1)
   JOIN relatorio_ordem_servico d ON d.revisao_id=r.id AND d.id=NEW.relatorio_id
   WHERE o.id=NEW.ordem_servico_id AND o.equipamento_id=NEW.equipamento_id
    AND o.frente_trabalho_id=NEW.frente_trabalho_id AND o.responsavel_id=NEW.responsavel_id
    AND o.situacao='COMPLETED' AND r.situacao='SEALED'
    AND (NEW.versao_checklist_id IS NULL OR NEW.versao_checklist_id=r.versao_checklist_id)
    AND EXISTS(SELECT 1 FROM confirmacao_manifesto c WHERE c.revisao_id=r.id
      AND c.signatario_id=o.responsavel_id AND c.hash_conteudo=r.sha256)) THEN
   RAISE EXCEPTION 'Atendimento exige inspecao concluida e PDF da revisao confirmada' USING ERRCODE='23514';
  END IF;
 END IF;
 RETURN NEW;
END $$;
