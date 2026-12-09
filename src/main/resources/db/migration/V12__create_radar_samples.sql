-- Novos fatos mensais declarados por supervisor; sem inferir falhas de NC ou importar exemplos.
-- Nao transforma dados legados. Frente/frota preservam contexto da coleta.
CREATE TABLE amostra_radar (
 id uuid PRIMARY KEY, equipamento_id uuid NOT NULL REFERENCES equipamento(id),
 frente_trabalho_id uuid NOT NULL REFERENCES frente_trabalho(id), frota varchar(50) NOT NULL,
 periodo date NOT NULL CHECK(extract(day from periodo)=1),
 horas_operacao double precision NOT NULL CHECK(horas_operacao>=0 AND horas_operacao<'Infinity'::float8),
 horas_reparo double precision NOT NULL CHECK(horas_reparo>=0 AND horas_reparo<'Infinity'::float8),
 falhas_resolvidas bigint NOT NULL CHECK(falhas_resolvidas>=0),
 fonte text NOT NULL CHECK(length(trim(fonte)) BETWEEN 1 AND 2000),
 registrada_por_id uuid NOT NULL REFERENCES usuario(id), registrada_em timestamptz NOT NULL DEFAULT now(),
 UNIQUE(equipamento_id,periodo)
);
CREATE INDEX amostra_radar_frente_periodo ON amostra_radar(frente_trabalho_id,periodo,equipamento_id);
CREATE TABLE causa_amostra_radar (
 amostra_id uuid NOT NULL REFERENCES amostra_radar(id), nome varchar(160) NOT NULL CHECK(length(trim(nome))>0),
 quantidade bigint NOT NULL CHECK(quantidade>0), PRIMARY KEY(amostra_id,nome)
);
CREATE FUNCTION validar_total_causas_radar() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target uuid;
BEGIN
 target:=coalesce(to_jsonb(NEW)->>'amostra_id',to_jsonb(NEW)->>'id')::uuid;
 IF (SELECT falhas_resolvidas FROM amostra_radar WHERE id=target) <> (SELECT coalesce(sum(quantidade),0) FROM causa_amostra_radar WHERE amostra_id=target)
 THEN RAISE EXCEPTION 'Causas divergem do total de falhas' USING ERRCODE='23514'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER radar_total AFTER INSERT ON amostra_radar DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION validar_total_causas_radar();
CREATE CONSTRAINT TRIGGER radar_causas_total AFTER INSERT ON causa_amostra_radar DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION validar_total_causas_radar();
CREATE TRIGGER radar_imutavel BEFORE UPDATE OR DELETE ON amostra_radar FOR EACH ROW EXECUTE FUNCTION preservar_documento();
CREATE TRIGGER radar_causas_imutaveis BEFORE UPDATE OR DELETE ON causa_amostra_radar FOR EACH ROW EXECUTE FUNCTION preservar_documento();
