CREATE TABLE relatorio_ordem_servico (
    id uuid PRIMARY KEY,
    revisao_id uuid NOT NULL REFERENCES revisao_ordem_servico(id),
    versao_template varchar(40) NOT NULL,
    sha256 char(64) NOT NULL,
    conteudo bytea NOT NULL,
    gerado_em timestamptz NOT NULL DEFAULT now(),
    UNIQUE(revisao_id,versao_template)
);
CREATE FUNCTION preservar_documento() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Documento historico imutavel';
END $$;
CREATE TRIGGER relatorio_imutavel BEFORE UPDATE OR DELETE ON relatorio_ordem_servico
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
CREATE TRIGGER confirmacao_imutavel BEFORE UPDATE OR DELETE ON confirmacao_manifesto
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
