-- Eventos existentes permanecem íntegros. Não é possível reconstruir seus
-- valores históricos a partir do estado atual da programação.
ALTER TABLE historico_agendamento
    ADD COLUMN equipamento_id uuid REFERENCES equipamento(id),
    ADD COLUMN frente_trabalho_id uuid REFERENCES frente_trabalho(id),
    ADD COLUMN responsavel_id uuid REFERENCES usuario(id),
    ADD COLUMN inicio_previsto timestamptz,
    ADD COLUMN fim_previsto timestamptz,
    ADD COLUMN situacao varchar(20),
    ADD COLUMN versao_checklist_id uuid REFERENCES versao_checklist(id),
    ADD COLUMN operador varchar(160),
    ADD CONSTRAINT historico_agendamento_snapshot_coerente CHECK (
        (num_nonnulls(equipamento_id, frente_trabalho_id, responsavel_id, inicio_previsto,
                      fim_previsto, situacao, operador, versao_checklist_id) = 0)
        OR
        (num_nonnulls(equipamento_id, frente_trabalho_id, responsavel_id, inicio_previsto,
                      fim_previsto, situacao, operador) = 7
         AND fim_previsto > inicio_previsto AND situacao IN ('RESERVED', 'FULFILLED', 'CANCELLED'))
    );
