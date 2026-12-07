CREATE TABLE modelo_checklist (
    id uuid PRIMARY KEY,
    nome varchar(160) NOT NULL,
    categoria_id uuid NOT NULL REFERENCES categoria_equipamento(id)
);
CREATE TABLE versao_checklist (
    id uuid PRIMARY KEY,
    modelo_checklist_id uuid NOT NULL REFERENCES modelo_checklist(id),
    numero integer NOT NULL CHECK (numero > 0),
    situacao varchar(20) NOT NULL CHECK (situacao IN ('DRAFT','PUBLISHED','ARCHIVED')),
    UNIQUE(modelo_checklist_id, numero)
);
CREATE UNIQUE INDEX uma_versao_publicada ON versao_checklist(modelo_checklist_id) WHERE situacao='PUBLISHED';
CREATE TABLE grupo_checklist (
    id uuid PRIMARY KEY,
    versao_id uuid NOT NULL REFERENCES versao_checklist(id),
    titulo varchar(160) NOT NULL,
    ordem integer NOT NULL CHECK (ordem > 0),
    UNIQUE(versao_id, ordem)
);
CREATE TABLE item_checklist (
    id uuid PRIMARY KEY,
    grupo_id uuid NOT NULL REFERENCES grupo_checklist(id),
    codigo varchar(40) NOT NULL,
    descricao text NOT NULL,
    ordem integer NOT NULL CHECK (ordem > 0),
    obrigatorio boolean NOT NULL,
    permite_nao_aplicavel boolean NOT NULL,
    exige_observacao_nao_conformidade boolean NOT NULL,
    exige_evidencia_nao_conformidade boolean NOT NULL,
    UNIQUE(grupo_id, ordem)
);
CREATE FUNCTION proteger_item_checklist() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE version_id uuid; version_status text;
BEGIN
    IF TG_OP='UPDATE' AND NEW.grupo_id <> OLD.grupo_id THEN
        RAISE EXCEPTION 'Mudar grupo exige recriar item em rascunho';
    END IF;
    SELECT v.id,v.situacao INTO version_id,version_status FROM versao_checklist v
        JOIN grupo_checklist g ON g.versao_id=v.id
        WHERE g.id=CASE WHEN TG_OP='DELETE' THEN OLD.grupo_id ELSE NEW.grupo_id END FOR UPDATE OF v;
    IF version_status <> 'DRAFT' THEN RAISE EXCEPTION 'Checklist publicado e imutavel'; END IF;
    IF TG_OP <> 'DELETE' AND EXISTS(SELECT 1 FROM item_checklist i JOIN grupo_checklist g ON g.id=i.grupo_id
        WHERE g.versao_id=version_id AND i.codigo=NEW.codigo AND i.id<>NEW.id) THEN
        RAISE EXCEPTION 'Codigo repetido na versao' USING ERRCODE='23505';
    END IF;
    IF TG_OP='DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER item_checklist_integridade BEFORE INSERT OR UPDATE OR DELETE ON item_checklist
    FOR EACH ROW EXECUTE FUNCTION proteger_item_checklist();
CREATE FUNCTION proteger_grupo_checklist() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE state text;
BEGIN
    IF TG_OP='UPDATE' AND NEW.versao_id<>OLD.versao_id THEN RAISE EXCEPTION 'Versao do grupo imutavel'; END IF;
    SELECT situacao INTO state FROM versao_checklist
      WHERE id=CASE WHEN TG_OP='DELETE' THEN OLD.versao_id ELSE NEW.versao_id END FOR UPDATE;
    IF state <> 'DRAFT' THEN RAISE EXCEPTION 'Checklist publicado e imutavel'; END IF;
    IF TG_OP='DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER grupo_checklist_integridade BEFORE INSERT OR UPDATE OR DELETE ON grupo_checklist
    FOR EACH ROW EXECUTE FUNCTION proteger_grupo_checklist();
CREATE FUNCTION proteger_versao_checklist() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.situacao <> 'DRAFT' THEN
        IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Versao publicada preservada'; END IF;
        IF OLD.situacao<>'PUBLISHED' OR NEW.situacao<>'ARCHIVED'
           OR NEW.id<>OLD.id OR NEW.modelo_checklist_id<>OLD.modelo_checklist_id OR NEW.numero<>OLD.numero THEN
            RAISE EXCEPTION 'Versao publicada imutavel';
        END IF;
    END IF;
    IF TG_OP='DELETE' THEN RETURN OLD; END IF;
    IF NEW.situacao='PUBLISHED' AND NOT EXISTS(SELECT 1 FROM item_checklist i JOIN grupo_checklist g ON g.id=i.grupo_id WHERE g.versao_id=NEW.id) THEN
        RAISE EXCEPTION 'Checklist vazio';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER versao_checklist_integridade BEFORE UPDATE OR DELETE ON versao_checklist
    FOR EACH ROW EXECUTE FUNCTION proteger_versao_checklist();
CREATE TABLE revisao_ordem_servico (
    id uuid PRIMARY KEY,
    ordem_servico_id uuid NOT NULL REFERENCES ordem_servico(id),
    versao_checklist_id uuid NOT NULL REFERENCES versao_checklist(id),
    numero integer NOT NULL CHECK(numero>0),
    situacao varchar(20) NOT NULL CHECK(situacao IN ('DRAFT','SEALED')),
    versao bigint NOT NULL CHECK(versao>0),
    criada_por_id uuid NOT NULL REFERENCES usuario(id),
    criada_em timestamptz NOT NULL,
    selada_em timestamptz,
    manifesto text,
    sha256 char(64),
    UNIQUE(ordem_servico_id,numero),
    CHECK ((situacao='DRAFT' AND selada_em IS NULL AND manifesto IS NULL AND sha256 IS NULL)
       OR (situacao='SEALED' AND selada_em IS NOT NULL AND manifesto IS NOT NULL AND sha256 IS NOT NULL))
);
CREATE UNIQUE INDEX um_rascunho_por_ordem ON revisao_ordem_servico(ordem_servico_id) WHERE situacao='DRAFT';
CREATE TABLE resposta_ordem_servico (
    id uuid PRIMARY KEY,
    revisao_id uuid NOT NULL REFERENCES revisao_ordem_servico(id),
    item_id uuid NOT NULL REFERENCES item_checklist(id),
    condicao varchar(30) NOT NULL CHECK(condicao IN ('CONFORMING','NONCONFORMING','NOT_APPLICABLE')),
    observacao text NOT NULL,
    respondida_em timestamptz NOT NULL,
    UNIQUE(revisao_id,item_id)
);
CREATE TABLE evidencia_resposta (
    id uuid PRIMARY KEY,
    resposta_id uuid NOT NULL REFERENCES resposta_ordem_servico(id),
    nome_original varchar(255) NOT NULL,
    tipo_conteudo varchar(100) NOT NULL,
    sha256 char(64) NOT NULL,
    conteudo bytea NOT NULL CHECK(octet_length(conteudo) BETWEEN 1 AND 10485760),
    criada_em timestamptz NOT NULL
);
CREATE FUNCTION proteger_resposta() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE revision_version uuid; item_version uuid; state text;
BEGIN
    IF TG_OP='UPDATE' AND (NEW.revisao_id<>OLD.revisao_id OR NEW.item_id<>OLD.item_id) THEN
      RAISE EXCEPTION 'Vinculo da resposta imutavel';
    END IF;
    SELECT situacao,versao_checklist_id INTO state,revision_version FROM revisao_ordem_servico
      WHERE id=CASE WHEN TG_OP='DELETE' THEN OLD.revisao_id ELSE NEW.revisao_id END FOR UPDATE;
    IF state<>'DRAFT' THEN RAISE EXCEPTION 'Revisao selada imutavel'; END IF;
    IF TG_OP='DELETE' THEN RETURN OLD; END IF;
    SELECT g.versao_id INTO item_version FROM item_checklist i JOIN grupo_checklist g ON g.id=i.grupo_id WHERE i.id=NEW.item_id;
    IF revision_version IS DISTINCT FROM item_version THEN RAISE EXCEPTION 'Item de outra versao'; END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER resposta_integridade BEFORE INSERT OR UPDATE OR DELETE ON resposta_ordem_servico
 FOR EACH ROW EXECUTE FUNCTION proteger_resposta();
CREATE FUNCTION proteger_revisao_selada() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.situacao='SEALED' THEN RAISE EXCEPTION 'Revisao selada imutavel'; END IF;
    IF TG_OP='DELETE' THEN RETURN OLD; END IF;
    IF NEW.ordem_servico_id<>OLD.ordem_servico_id OR NEW.versao_checklist_id<>OLD.versao_checklist_id THEN
      RAISE EXCEPTION 'Vinculo da revisao imutavel';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER revisao_imutavel BEFORE UPDATE OR DELETE ON revisao_ordem_servico
 FOR EACH ROW EXECUTE FUNCTION proteger_revisao_selada();
