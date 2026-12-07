package com.asagitech.management.documents.adapters.out.persistence;

import com.asagitech.management.documents.application.ReportRepository;
import com.asagitech.management.platform.api.*;
import java.sql.*;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcReportRepository implements ReportRepository {
  private final JdbcClient jdbc;

  public JdbcReportRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  public Source source(UUID id) {
    return jdbc.sql(
            """
            select r.*,o.frente_trabalho_id,exists(select 1 from confirmacao_manifesto c where c.revisao_id=r.id) as confirmado
            from revisao_ordem_servico r join ordem_servico o on o.id=r.ordem_servico_id where r.id=? and r.situacao='SEALED'
            """)
        .param(id)
        .query((row, index) ->
            new Source(
                id,
                row.getObject("frente_trabalho_id", UUID.class),
                new CanonicalManifest(row.getString("manifesto"), row.getString("sha256")),
                row.getBoolean("confirmado")))
        .optional()
        .orElseThrow(() ->
            new BusinessException(
                BusinessException.Kind.NOT_FOUND,
                "SEALED_REVISION_NOT_FOUND",
                "Revisão selada não encontrada."));
  }

  @Override
  public Optional<Report> findForRevision(UUID id, String template) {
    return jdbc.sql(
            "select * from relatorio_ordem_servico where revisao_id=? and versao_template=?")
        .params(id, template)
        .query(this::map)
        .optional();
  }

  @Override
  public Report find(UUID id) {
    return jdbc.sql("select * from relatorio_ordem_servico where id=?")
        .param(id)
        .query(this::map)
        .optional()
        .orElseThrow(() ->
            new BusinessException(
                BusinessException.Kind.NOT_FOUND, "REPORT_NOT_FOUND", "Relatório não encontrado."));
  }

  @Override
  public Report save(Report report) {
    jdbc.sql(
            "insert into relatorio_ordem_servico(id,revisao_id,versao_template,sha256,conteudo)"
                + " values(?,?,?,?,?) on conflict(revisao_id,versao_template) do nothing")
        .params(
            report.id(), report.revisionId(), report.template(), report.hash(), report.content())
        .update();
    return findForRevision(report.revisionId(), report.template()).orElseThrow();
  }

  private Report map(ResultSet row, int index) throws SQLException {
    return new Report(
        row.getObject("id", UUID.class),
        row.getObject("revisao_id", UUID.class),
        row.getString("versao_template"),
        row.getString("sha256"),
        row.getBytes("conteudo"));
  }
}
