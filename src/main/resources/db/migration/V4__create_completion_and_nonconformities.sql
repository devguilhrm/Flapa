CREATE TABLE componente (
    id uuid PRIMARY KEY,
    nome varchar(120) NOT NULL UNIQUE
);
CREATE TABLE tipo_defeito (
    id uuid PRIMARY KEY,
    nome varchar(120) NOT NULL UNIQUE
);
CREATE TABLE nao_conformidade (
    id uuid PRIMARY KEY,
    resposta_origem_id uuid NOT NULL REFERENCES resposta_ordem_servico(id),
    componente_id uuid NOT NULL REFERENCES componente(id),
    tipo_defeito_id uuid NOT NULL REFERENCES tipo_defeito(id),
    descricao text NOT NULL CHECK(length(trim(descricao))>0),
    criticidade varchar(20) NOT NULL CHECK(criticidade IN ('LOW','MEDIUM','HIGH','CRITICAL')),
    situacao varchar(30) NOT NULL CHECK(situacao IN ('OPEN','ASSIGNED','IN_PROGRESS','AWAITING_REVIEW','COMPLETED','CANCELLED')),
    responsavel_id uuid REFERENCES usuario(id),
    prazo_conclusao_em timestamptz,
    aberta_em timestamptz NOT NULL,
    concluida_em timestamptz,
    versao bigint NOT NULL CHECK(versao>0)
);
CREATE TABLE ciclo_tratamento (
    id uuid PRIMARY KEY,
    nao_conformidade_id uuid NOT NULL REFERENCES nao_conformidade(id),
    numero integer NOT NULL CHECK(numero>0),
    iniciado_em timestamptz NOT NULL,
    submetido_em timestamptz,
    encerrado_em timestamptz,
    UNIQUE(nao_conformidade_id,numero)
);
CREATE UNIQUE INDEX um_ciclo_aberto ON ciclo_tratamento(nao_conformidade_id) WHERE encerrado_em IS NULL;
CREATE TABLE acao_corretiva (
    id uuid PRIMARY KEY,
    ciclo_tratamento_id uuid NOT NULL REFERENCES ciclo_tratamento(id),
    executada_por_id uuid NOT NULL REFERENCES usuario(id),
    descricao text NOT NULL CHECK(length(trim(descricao))>0),
    iniciada_em timestamptz NOT NULL,
    concluida_em timestamptz NOT NULL,
    CHECK(concluida_em>=iniciada_em)
);
CREATE TABLE validacao_correcao (
    id uuid PRIMARY KEY,
    ciclo_tratamento_id uuid NOT NULL UNIQUE REFERENCES ciclo_tratamento(id),
    validador_id uuid NOT NULL REFERENCES usuario(id),
    resultado varchar(20) NOT NULL CHECK(resultado IN ('APPROVED','REJECTED')),
    observacao text NOT NULL CHECK(length(trim(observacao))>0),
    validada_em timestamptz NOT NULL
);
CREATE TABLE historico_nao_conformidade (
    id uuid PRIMARY KEY,
    nao_conformidade_id uuid NOT NULL REFERENCES nao_conformidade(id),
    ator_id uuid NOT NULL REFERENCES usuario(id),
    acao varchar(100) NOT NULL,
    observacao text NOT NULL,
    ocorrido_em timestamptz NOT NULL
);
CREATE TABLE confirmacao_manifesto (
    id uuid PRIMARY KEY,
    revisao_id uuid NOT NULL REFERENCES revisao_ordem_servico(id),
    signatario_id uuid NOT NULL REFERENCES usuario(id),
    hash_conteudo char(64) NOT NULL,
    intencao text NOT NULL CHECK(length(trim(intencao))>0),
    recebida_em timestamptz NOT NULL,
    UNIQUE(revisao_id,signatario_id)
);
CREATE FUNCTION proteger_evidencia() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE state text;
BEGIN
    IF TG_OP<>'INSERT' THEN RAISE EXCEPTION 'Evidencia preservada'; END IF;
    SELECT v.situacao INTO state FROM revisao_ordem_servico v JOIN resposta_ordem_servico r ON r.revisao_id=v.id
        WHERE r.id=NEW.resposta_id FOR UPDATE OF v;
    IF state<>'DRAFT' THEN RAISE EXCEPTION 'Revisao selada imutavel'; END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER evidencia_imutavel BEFORE INSERT OR UPDATE OR DELETE ON evidencia_resposta
 FOR EACH ROW EXECUTE FUNCTION proteger_evidencia();
