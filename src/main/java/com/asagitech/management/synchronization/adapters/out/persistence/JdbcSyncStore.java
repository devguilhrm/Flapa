package com.asagitech.management.synchronization.adapters.out.persistence;

import com.asagitech.management.platform.api.BusinessException;
import com.asagitech.management.synchronization.api.SyncOperations.Receipt;
import com.asagitech.management.synchronization.application.SyncStore;
import com.asagitech.management.synchronization.domain.OfflineOperation;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** SQL do protocolo; não executa comandos de negócio nem decide transições. */
@Repository
@Profile("!base")
public class JdbcSyncStore implements SyncStore {
  private final JdbcClient jdbc;

  public JdbcSyncStore(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  public void register(UUID actor, UUID device, String description) {
    jdbc.sql(
            "insert into dispositivo(id,usuario_id,descricao) values(?,?,?) on conflict do nothing")
        .params(device, actor, description)
        .update();
  }

  @Override
  public void lockOwner(UUID actor, UUID device) {
    var owner =
        jdbc.sql("select usuario_id from dispositivo where id=? and revogado_em is null for update")
            .param(device)
            .query(UUID.class)
            .optional();
    if (owner.isEmpty() || !owner.get().equals(actor))
      throw new BusinessException(
          BusinessException.Kind.FORBIDDEN, "DEVICE_FORBIDDEN", "Dispositivo sem autorização.");
  }

  @Override
  public Optional<StoredReceipt> find(UUID device, UUID operation) {
    return jdbc.sql("select * from operacao_sincronizacao where dispositivo_id=? and id=?")
        .params(device, operation)
        .query(
            (row, index) ->
                new StoredReceipt(
                    row.getString("hash_conteudo"),
                    new Receipt(operation, row.getString("situacao"), row.getString("resultado"))))
        .optional();
  }

  @Override
  public boolean applied(UUID device, UUID dependency) {
    return jdbc.sql(
            "select exists(select 1 from operacao_sincronizacao where dispositivo_id=? and id=? and"
                + " situacao='APPLIED')")
        .params(device, dependency)
        .query(Boolean.class)
        .single();
  }

  @Override
  public void save(OfflineOperation command, Receipt receipt) {
    jdbc.sql(
            "insert into"
                + " operacao_sincronizacao(dispositivo_id,id,tipo,hash_conteudo,situacao,resultado,conteudo,dependencia_id)"
                + " values(?,?,?,?,?,?,?,?)")
        .params(
            command.deviceId(),
            command.id(),
            command.type(),
            command.hash(),
            receipt.state(),
            receipt.result(),
            command.payload(),
            command.dependencyId())
        .update();
  }
}
