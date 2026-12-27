package com.asagitech.management.nonconformities.adapters.out.persistence;

import com.asagitech.management.nonconformities.api.NonconformityRegistration;
import com.asagitech.management.platform.api.BusinessException;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Escreve NC e vínculo somente pelo módulo proprietário, na transação da selagem. */
@Repository
@Profile("!base")
public class JdbcNonconformityRegistration implements NonconformityRegistration {
  private final JdbcClient jdbc;
  private final com.asagitech.management.nonconformities.application.NonconformityEvents events;

  public JdbcNonconformityRegistration(JdbcClient jdbc,com.asagitech.management.nonconformities.application.NonconformityEvents events) {
    this.jdbc = jdbc;
    this.events = events;
  }

  @Override
  public void register(UUID revisionId, UUID actorId, Finding finding) {
    boolean exists =
        jdbc.sql("select exists(select 1 from nao_conformidade where id=?)")
            .param(finding.id())
            .query(Boolean.class)
            .single();
    if (exists) {
      boolean matches =
          jdbc.sql(
                  """
select exists(select 1 from nao_conformidade n
join resposta_ordem_servico original on original.id=n.resposta_origem_id
join revisao_ordem_servico source on source.id=original.revisao_id
join revisao_ordem_servico target on target.ordem_servico_id=source.ordem_servico_id
where target.id=? and target.revisao_origem_id is not null and n.id=? and original.item_id=?
and n.componente_id=? and n.tipo_defeito_id=? and n.criticidade=? and n.descricao=?)
""")
              .params(
                  revisionId,
                  finding.id(),
                  finding.itemId(),
                  finding.componentId(),
                  finding.defectTypeId(),
                  finding.severity(),
                  finding.description())
              .query(Boolean.class)
              .single();
      if (!matches)
        throw new BusinessException(
            BusinessException.Kind.CONFLICT,
            "FINDING_CONFLICT",
            "Não conformidade pertence a outro contexto ou classificação.");
    } else {
      jdbc.sql(
              """
insert into nao_conformidade(id,resposta_origem_id,componente_id,tipo_defeito_id,descricao,criticidade,situacao,aberta_em,versao)
select ?,id,?,?,?,?,'OPEN',now(),1 from resposta_ordem_servico where revisao_id=? and item_id=?
""")
          .params(
              finding.id(),
              finding.componentId(),
              finding.defectTypeId(),
              finding.description(),
              finding.severity(),
              revisionId,
              finding.itemId())
          .update();
      jdbc.sql("insert into historico_nao_conformidade values(?,?,?,'OPENED',?,now())")
          .params(UUID.randomUUID(), finding.id(), actorId, finding.description())
          .update();
      var origin=jdbc.sql("select o.id,o.frente_trabalho_id from ordem_servico o join revisao_ordem_servico r on r.ordem_servico_id=o.id where r.id=?").param(revisionId).query().singleRow();
      events.append(new com.asagitech.management.nonconformities.application.NonconformityEvents.Context(
        finding.id(),1,(UUID)origin.get("frente_trabalho_id"),(UUID)origin.get("id"),revisionId,null,finding.severity()),actorId,"OPENED",finding.description());
    }
    jdbc.sql(
            "insert into nao_conformidade_revisao select ?,id from resposta_ordem_servico where"
                + " revisao_id=? and item_id=?")
        .params(finding.id(), revisionId, finding.itemId())
        .update();
  }
}
