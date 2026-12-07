CREATE TABLE agendamento_ordem_servico (
 id uuid PRIMARY KEY,
 equipamento_id uuid NOT NULL REFERENCES equipamento(id),
 frente_trabalho_id uuid NOT NULL REFERENCES frente_trabalho(id),
 responsavel_id uuid NOT NULL REFERENCES usuario(id),
 inicio_previsto timestamptz NOT NULL,
 fim_previsto timestamptz NOT NULL,
 situacao varchar(20) NOT NULL CHECK(situacao IN ('RESERVED','FULFILLED','CANCELLED')),
 ordem_servico_id uuid UNIQUE REFERENCES ordem_servico(id),
 motivo_cancelamento text,
 versao bigint NOT NULL CHECK(versao>0),
 CHECK(fim_previsto>inicio_previsto),
 CHECK((situacao='FULFILLED')=(ordem_servico_id IS NOT NULL)),
 CHECK(situacao<>'CANCELLED' OR (motivo_cancelamento IS NOT NULL AND length(trim(motivo_cancelamento))>0))
);
CREATE INDEX agenda_frente_inicio ON agendamento_ordem_servico(frente_trabalho_id,inicio_previsto,id);
CREATE FUNCTION validar_agendamento() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 PERFORM id FROM equipamento WHERE id=NEW.equipamento_id FOR UPDATE;
 IF NEW.situacao<>'CANCELLED' AND EXISTS(SELECT 1 FROM agendamento_ordem_servico a
  WHERE a.equipamento_id=NEW.equipamento_id AND a.id<>NEW.id AND a.situacao<>'CANCELLED'
  AND tstzrange(a.inicio_previsto,a.fim_previsto,'[)') && tstzrange(NEW.inicio_previsto,NEW.fim_previsto,'[)')) THEN
  RAISE EXCEPTION 'Reserva sobreposta' USING ERRCODE='23514';
 END IF;
 IF NEW.ordem_servico_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM ordem_servico o
  WHERE o.id=NEW.ordem_servico_id AND o.equipamento_id=NEW.equipamento_id AND o.frente_trabalho_id=NEW.frente_trabalho_id
  AND o.situacao='OPEN' AND EXISTS(SELECT 1 FROM revisao_ordem_servico r WHERE r.ordem_servico_id=o.id AND r.situacao='SEALED')) THEN
  RAISE EXCEPTION 'Ordem incompatível ou não executada' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER agendamento_integridade BEFORE INSERT OR UPDATE ON agendamento_ordem_servico
 FOR EACH ROW EXECUTE FUNCTION validar_agendamento();
