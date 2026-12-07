CREATE TABLE usuario (
    id uuid PRIMARY KEY,
    identidade_externa varchar(255) NOT NULL UNIQUE,
    nome varchar(160) NOT NULL,
    ativo boolean NOT NULL DEFAULT true
);
CREATE TABLE frente_trabalho (
    id uuid PRIMARY KEY,
    codigo varchar(40) NOT NULL UNIQUE,
    nome varchar(160) NOT NULL
);
CREATE TABLE usuario_frente (
    usuario_id uuid NOT NULL REFERENCES usuario(id),
    frente_trabalho_id uuid NOT NULL REFERENCES frente_trabalho(id),
    PRIMARY KEY (usuario_id, frente_trabalho_id)
);
CREATE TABLE fabricante (
    id uuid PRIMARY KEY,
    nome varchar(120) NOT NULL UNIQUE
);
CREATE TABLE categoria_equipamento (
    id uuid PRIMARY KEY,
    nome varchar(120) NOT NULL UNIQUE
);
CREATE TABLE modelo_equipamento (
    id uuid PRIMARY KEY,
    fabricante_id uuid NOT NULL REFERENCES fabricante(id),
    categoria_id uuid NOT NULL REFERENCES categoria_equipamento(id),
    nome varchar(120) NOT NULL,
    UNIQUE (fabricante_id, nome)
);
CREATE TABLE equipamento (
    id uuid PRIMARY KEY,
    modelo_id uuid NOT NULL REFERENCES modelo_equipamento(id),
    frota varchar(50) NOT NULL UNIQUE,
    ativo boolean NOT NULL DEFAULT true
);
CREATE TABLE lotacao_equipamento (
    id uuid PRIMARY KEY,
    equipamento_id uuid NOT NULL REFERENCES equipamento(id),
    frente_trabalho_id uuid NOT NULL REFERENCES frente_trabalho(id),
    inicio timestamptz NOT NULL,
    fim timestamptz,
    CHECK (fim IS NULL OR fim > inicio)
);
CREATE UNIQUE INDEX equipamento_uma_lotacao_aberta ON lotacao_equipamento(equipamento_id) WHERE fim IS NULL;
CREATE TABLE ordem_servico (
    id uuid PRIMARY KEY,
    equipamento_id uuid NOT NULL REFERENCES equipamento(id),
    frente_trabalho_id uuid NOT NULL REFERENCES frente_trabalho(id),
    criada_por_id uuid NOT NULL REFERENCES usuario(id),
    aberta_em timestamptz NOT NULL,
    situacao varchar(20) NOT NULL CHECK (situacao IN ('OPEN', 'CANCELLED')),
    versao bigint NOT NULL CHECK (versao > 0),
    motivo_cancelamento text,
    cancelada_em timestamptz,
    CHECK ((situacao = 'OPEN' AND cancelada_em IS NULL AND motivo_cancelamento IS NULL)
        OR (situacao = 'CANCELLED' AND cancelada_em >= aberta_em AND length(trim(motivo_cancelamento)) > 0))
);
CREATE INDEX ordem_por_frente_data ON ordem_servico(frente_trabalho_id, aberta_em, id);
CREATE TABLE auditoria (
    id uuid PRIMARY KEY,
    ator_id uuid NOT NULL REFERENCES usuario(id),
    ordem_servico_id uuid NOT NULL REFERENCES ordem_servico(id),
    acao varchar(100) NOT NULL,
    versao_agregado bigint NOT NULL,
    ocorrido_em timestamptz NOT NULL
);
CREATE TABLE evento_saida (
    id uuid PRIMARY KEY,
    tipo_evento varchar(100) NOT NULL,
    versao_esquema integer NOT NULL DEFAULT 1,
    agregado_id uuid NOT NULL,
    versao_agregado bigint NOT NULL,
    conteudo jsonb NOT NULL,
    criado_em timestamptz NOT NULL,
    publicado_em timestamptz,
    UNIQUE (agregado_id, versao_agregado)
);
