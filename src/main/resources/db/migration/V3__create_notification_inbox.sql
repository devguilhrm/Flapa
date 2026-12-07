CREATE TABLE evento_processado (
    consumidor varchar(100) NOT NULL,
    evento_id uuid NOT NULL,
    processado_em timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(consumidor,evento_id)
);
CREATE TABLE notificacao (
    id uuid PRIMARY KEY,
    evento_id uuid NOT NULL,
    destinatario_id uuid NOT NULL REFERENCES usuario(id),
    ordem_servico_id uuid NOT NULL REFERENCES ordem_servico(id),
    tipo varchar(100) NOT NULL,
    criada_em timestamptz NOT NULL DEFAULT now(),
    lida_em timestamptz,
    UNIQUE(evento_id,destinatario_id)
);
CREATE INDEX notificacao_por_usuario ON notificacao(destinatario_id,criada_em,id);
ALTER TABLE evento_saida ADD COLUMN tentativas integer NOT NULL DEFAULT 0;
