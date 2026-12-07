CREATE TABLE dispositivo (
    id uuid PRIMARY KEY,
    usuario_id uuid NOT NULL REFERENCES usuario(id),
    descricao varchar(160) NOT NULL,
    revogado_em timestamptz
);
CREATE TABLE operacao_sincronizacao (
    dispositivo_id uuid NOT NULL REFERENCES dispositivo(id),
    id uuid NOT NULL,
    tipo varchar(80) NOT NULL,
    hash_conteudo char(64) NOT NULL,
    situacao varchar(20) NOT NULL CHECK(situacao IN ('APPLIED','CONFLICT','REJECTED')),
    resultado text NOT NULL,
    recebida_em timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(dispositivo_id,id)
);
