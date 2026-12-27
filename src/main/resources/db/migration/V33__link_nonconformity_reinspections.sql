CREATE TABLE reinspecao_nc (
 id uuid PRIMARY KEY,
 nao_conformidade_id uuid NOT NULL REFERENCES nao_conformidade(id),
 resposta_reinspecao_id uuid NOT NULL REFERENCES resposta_ordem_servico(id),
 ator_id uuid NOT NULL REFERENCES usuario(id),
 vinculada_em timestamptz NOT NULL,
 UNIQUE(nao_conformidade_id,resposta_reinspecao_id)
);
CREATE TRIGGER reinspecao_nc_preservada BEFORE UPDATE OR DELETE ON reinspecao_nc
 FOR EACH ROW EXECUTE FUNCTION preservar_documento();
CREATE FUNCTION validar_reinspecao_nc() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM nao_conformidade n JOIN resposta_ordem_servico source ON source.id=n.resposta_origem_id
  JOIN revisao_ordem_servico sr ON sr.id=source.revisao_id JOIN ordem_servico so ON so.id=sr.ordem_servico_id
  JOIN resposta_ordem_servico target ON target.id=NEW.resposta_reinspecao_id JOIN revisao_ordem_servico tr ON tr.id=target.revisao_id
  JOIN ordem_servico tor ON tor.id=tr.ordem_servico_id WHERE n.id=NEW.nao_conformidade_id
  AND n.situacao NOT IN ('COMPLETED','CANCELLED')
  AND EXISTS(SELECT 1 FROM usuario u WHERE u.id=NEW.ator_id AND u.ativo)
  AND so.equipamento_id=tor.equipamento_id AND so.id<>tor.id AND source.item_id=target.item_id
  AND target.condicao='CONFORMING' AND tr.situacao='SEALED' AND tor.situacao='COMPLETED' AND tor.aberta_em>=n.aberta_em
  AND EXISTS(SELECT 1 FROM confirmacao_manifesto c WHERE c.revisao_id=tr.id AND c.hash_conteudo=tr.sha256)
  AND NOT EXISTS(SELECT 1 FROM revisao_ordem_servico newer WHERE newer.ordem_servico_id=tor.id AND newer.numero>tr.numero)
  AND EXISTS(SELECT 1 FROM usuario_frente f WHERE f.usuario_id=NEW.ator_id AND f.frente_trabalho_id=so.frente_trabalho_id)
  AND EXISTS(SELECT 1 FROM usuario_frente f WHERE f.usuario_id=NEW.ator_id AND f.frente_trabalho_id=tor.frente_trabalho_id)) THEN
  RAISE EXCEPTION 'Reinspeção incompatível com a NC' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER reinspecao_nc_compativel BEFORE INSERT ON reinspecao_nc FOR EACH ROW EXECUTE FUNCTION validar_reinspecao_nc();
