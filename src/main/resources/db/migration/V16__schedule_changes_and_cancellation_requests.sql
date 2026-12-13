-- Não altera reservas existentes. Sobreposições legadas do mesmo responsável precisam
-- de reprogramação explícita antes da migration; a exclusão falha sem apagar dados.
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE agendamento_ordem_servico ADD CONSTRAINT agenda_responsavel_sem_sobreposicao
 EXCLUDE USING gist (responsavel_id WITH =, tstzrange(inicio_previsto,fim_previsto,'[)') WITH &&)
 WHERE (situacao<>'CANCELLED');
CREATE TABLE historico_agendamento (
 id uuid PRIMARY KEY,
 agendamento_id uuid NOT NULL REFERENCES agendamento_ordem_servico(id),
 ator_id uuid NOT NULL REFERENCES usuario(id),
 acao varchar(40) NOT NULL,
 motivo text NOT NULL CHECK(length(trim(motivo))>0),
 versao bigint NOT NULL CHECK(versao>0),
 ocorrido_em timestamptz NOT NULL DEFAULT now(),
 UNIQUE(agendamento_id,versao)
);
CREATE TRIGGER historico_agendamento_preservado BEFORE UPDATE OR DELETE ON historico_agendamento
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
CREATE TABLE pedido_cancelamento_agendamento (
 id uuid PRIMARY KEY,
 agendamento_id uuid NOT NULL REFERENCES agendamento_ordem_servico(id),
 solicitante_id uuid NOT NULL REFERENCES usuario(id),
 motivo text NOT NULL CHECK(length(trim(motivo))>0),
 situacao varchar(20) NOT NULL CHECK(situacao IN ('PENDING','APPROVED','REJECTED')),
 solicitado_em timestamptz NOT NULL DEFAULT now(),
 decisor_id uuid REFERENCES usuario(id),
 motivo_decisao text,
 decidido_em timestamptz,
 CHECK ((situacao='PENDING' AND decisor_id IS NULL AND motivo_decisao IS NULL AND decidido_em IS NULL)
 OR (situacao<>'PENDING' AND decisor_id IS NOT NULL AND length(trim(motivo_decisao))>0 AND decidido_em>=solicitado_em))
);
CREATE UNIQUE INDEX agenda_um_pedido_pendente ON pedido_cancelamento_agendamento(agendamento_id) WHERE situacao='PENDING';
CREATE INDEX agenda_pedido_recente ON pedido_cancelamento_agendamento(agendamento_id,solicitado_em,id);
