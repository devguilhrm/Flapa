package com.asagitech.management.documents.adapters.out.persistence;

import com.asagitech.management.documents.api.RevisionReports;
import com.asagitech.management.documents.application.ReportRepository;
import com.asagitech.management.platform.api.*;
import java.sql.*;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcReportRepository implements ReportRepository, RevisionReports {
  private final JdbcClient jdbc;
  private final com.asagitech.management.serviceorders.api.DocumentSource sources;

  public JdbcReportRepository(
      JdbcClient jdbc, com.asagitech.management.serviceorders.api.DocumentSource sources) {
    this.jdbc = jdbc;
    this.sources = sources;
  }

  @Override
  public com.asagitech.management.serviceorders.api.DocumentSource.Snapshot source(UUID id) {
    return sources.source(id);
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
        .orElseThrow(
            () ->
                new BusinessException(
                    BusinessException.Kind.NOT_FOUND,
                    "REPORT_NOT_FOUND",
                    "Relatório não encontrado."));
  }

  @Override
  public UUID requireAvailable(UUID revisionId) {
    return jdbc.sql(
            "select id from relatorio_ordem_servico where revisao_id=?"
                + " order by gerado_em desc,id limit 1")
        .param(revisionId)
        .query(UUID.class)
        .optional()
        .orElseThrow(() ->
            new BusinessException(
                BusinessException.Kind.CONFLICT,
                "SCHEDULE_REPORT_REQUIRED",
                "Emita o PDF da revisão concluída antes de atender a programação."));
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
