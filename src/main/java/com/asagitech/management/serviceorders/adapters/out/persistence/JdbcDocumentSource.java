package com.asagitech.management.serviceorders.adapters.out.persistence;

import com.asagitech.management.platform.api.*;
import com.asagitech.management.serviceorders.api.DocumentSource;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcDocumentSource implements DocumentSource {

  private final JdbcClient jdbc;

  public JdbcDocumentSource(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public Snapshot source(UUID id) {
    return jdbc.sql(
            """
            select r.*,o.frente_trabalho_id,coalesce(o.responsavel_id,o.criada_por_id) as owner_id,exists(select 1 from confirmacao_manifesto c where c.revisao_id=r.id) as confirmado
            from revisao_ordem_servico r join ordem_servico o on o.id=r.ordem_servico_id where r.id=? and r.situacao='SEALED'
            """)
        .param(id)
        .query((row, index) ->
            new Snapshot(
                id,
                row.getObject("ordem_servico_id", UUID.class),
                row.getObject("frente_trabalho_id", UUID.class),
                row.getObject("owner_id", UUID.class),
                new CanonicalManifest(row.getString("manifesto"), row.getString("sha256")),
                row.getBoolean("confirmado")))
        .optional()
        .orElseThrow(() ->
            new BusinessException(
                BusinessException.Kind.NOT_FOUND,
                "SEALED_REVISION_NOT_FOUND",
                "Revisão selada não encontrada."));
  }
}
