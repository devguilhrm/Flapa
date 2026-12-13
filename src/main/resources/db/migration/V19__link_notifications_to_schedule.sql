-- Avisos existentes já possuem uma ordem. Novos avisos referenciam exatamente
-- uma origem e preservam o motivo informado no evento da agenda.
ALTER TABLE notificacao
    ALTER COLUMN ordem_servico_id DROP NOT NULL,
    ADD COLUMN agendamento_id uuid REFERENCES agendamento_ordem_servico(id),
    ADD COLUMN motivo text,
    ADD CONSTRAINT notificacao_origem_unica CHECK (
        num_nonnulls(ordem_servico_id, agendamento_id) = 1
    );
