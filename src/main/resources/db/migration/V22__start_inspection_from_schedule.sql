-- Registros existentes continuam sem execução atribuída. O vínculo nasce
-- atomicamente com a OS iniciada e preserva o comando que recebeu confirmação.
CREATE TABLE execucao_agendamento (
    agendamento_id uuid PRIMARY KEY REFERENCES agendamento_ordem_servico(id),
    ordem_servico_id uuid NOT NULL UNIQUE REFERENCES ordem_servico(id),
    revisao_id uuid NOT NULL UNIQUE REFERENCES revisao_ordem_servico(id),
    versao_checklist_id uuid NOT NULL REFERENCES versao_checklist(id),
    ator_id uuid NOT NULL REFERENCES usuario(id),
    versao_base bigint NOT NULL CHECK (versao_base > 0)
);

CREATE FUNCTION validar_execucao_agendamento() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM agendamento_ordem_servico a
        JOIN ordem_servico o ON o.id=NEW.ordem_servico_id
        JOIN revisao_ordem_servico r ON r.id=NEW.revisao_id
        WHERE a.id=NEW.agendamento_id AND a.situacao='RESERVED'
          AND a.versao=NEW.versao_base+1 AND a.responsavel_id=NEW.ator_id
          AND o.equipamento_id=a.equipamento_id AND o.frente_trabalho_id=a.frente_trabalho_id
          AND o.responsavel_id=NEW.ator_id AND o.situacao='IN_PROGRESS'
          AND r.ordem_servico_id=o.id AND r.versao_checklist_id=NEW.versao_checklist_id
          AND (a.versao_checklist_id IS NULL OR a.versao_checklist_id=NEW.versao_checklist_id)
    ) THEN
        RAISE EXCEPTION 'Execucao incompativel com a programacao' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER execucao_agendamento_integridade BEFORE INSERT ON execucao_agendamento
    FOR EACH ROW EXECUTE FUNCTION validar_execucao_agendamento();
CREATE TRIGGER execucao_agendamento_preservada BEFORE UPDATE OR DELETE ON execucao_agendamento
    FOR EACH ROW EXECUTE FUNCTION preservar_documento();

CREATE FUNCTION preservar_programacao_iniciada() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM execucao_agendamento e WHERE e.agendamento_id=OLD.id) AND (
        NEW.equipamento_id IS DISTINCT FROM OLD.equipamento_id
        OR NEW.frente_trabalho_id IS DISTINCT FROM OLD.frente_trabalho_id
        OR NEW.responsavel_id IS DISTINCT FROM OLD.responsavel_id
        OR NEW.versao_checklist_id IS DISTINCT FROM OLD.versao_checklist_id
        OR NEW.inicio_previsto IS DISTINCT FROM OLD.inicio_previsto
        OR NEW.fim_previsto IS DISTINCT FROM OLD.fim_previsto
        OR NEW.operador IS DISTINCT FROM OLD.operador
        OR (NEW.situacao='CANCELLED' AND NOT EXISTS (
            SELECT 1 FROM execucao_agendamento e JOIN ordem_servico o ON o.id=e.ordem_servico_id
            WHERE e.agendamento_id=OLD.id AND o.situacao='CANCELLED'))
        OR (NEW.situacao='RESERVED' AND OLD.situacao='CANCELLED')
        OR (NEW.ordem_servico_id IS NOT NULL AND NEW.ordem_servico_id<>(
            SELECT ordem_servico_id FROM execucao_agendamento WHERE agendamento_id=OLD.id))
    ) THEN
        RAISE EXCEPTION 'Programacao possui execucao iniciada' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER programacao_iniciada_preservada BEFORE UPDATE ON agendamento_ordem_servico
    FOR EACH ROW EXECUTE FUNCTION preservar_programacao_iniciada();
