package com.asagitech.management.synchronization.adapters.out.persistence;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.*;
import com.asagitech.management.serviceorders.api.OrderOperationExecutor;
import com.asagitech.management.synchronization.api.SyncOperations;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.ObjectMapper;

@Repository
@Profile("!base")
public class JdbcSyncOperations implements SyncOperations {
  private final JdbcClient jdbc;
  private final AccessPolicy access;
  private final OrderOperationExecutor orders;
  private final TransactionRunner transactions;
  private final ObjectMapper json;

  public JdbcSyncOperations(
      JdbcClient jdbc,
      AccessPolicy access,
      OrderOperationExecutor orders,
      TransactionRunner transactions,
      ObjectMapper json) {
    this.jdbc = jdbc;
    this.access = access;
    this.orders = orders;
    this.transactions = transactions;
    this.json = json;
  }

  @Override
  public void register(String subject, UUID deviceId, String description) {
    transactions.execute(() -> {
      UUID actor = access.actor(subject);
      jdbc.sql(
              "insert into dispositivo(id,usuario_id,descricao) values(?,?,?) on conflict do"
                  + " nothing")
          .params(deviceId, actor, description)
          .update();
      owner(actor, deviceId);
      return null;
    });
  }

  private void owner(UUID actor, UUID device) {
    var owner =
        jdbc.sql("select usuario_id from dispositivo where id=? and revogado_em is null for update")
            .param(device)
            .query(UUID.class)
            .optional();
    if (owner.isEmpty() || !owner.get().equals(actor))
      throw new BusinessException(FORBIDDEN, "DEVICE_FORBIDDEN", "Dispositivo sem autorização.");
  }

  @Override
  public Receipt apply(
      String subject, UUID device, UUID operation, UUID dependency, String type, String payload) {
    String hash;
    try {
      hash =
          HexFormat.of()
              .formatHex(
                  MessageDigest.getInstance("SHA-256")
                      .digest(
                          json.writeValueAsBytes(
                              List.of(
                                  type,
                                  payload,
                                  dependency == null ? "" : dependency.toString()))));
    } catch (NoSuchAlgorithmException error) {
      throw new IllegalStateException(error);
    }
    return transactions.execute(() -> {
      owner(access.actor(subject), device);
      var previous =
          jdbc
              .sql("select * from operacao_sincronizacao where dispositivo_id=? and id=?")
              .params(device, operation)
              .query()
              .listOfRows()
              .stream()
              .findFirst();
      if (previous.isPresent()) {
        var row = previous.get();
        if (!hash.equals(row.get("hash_conteudo")))
          throw new BusinessException(
              CONFLICT, "IDEMPOTENCY_CONFLICT", "Chave recebida com conteúdo diferente.");
        if (row.get("situacao").equals("APPLIED")) orders.authorizeReplay(subject, type, payload);
        return new Receipt(operation, (String) row.get("situacao"), (String) row.get("resultado"));
      }
      if (dependency != null
          && !jdbc.sql(
                  "select exists(select 1 from operacao_sincronizacao where dispositivo_id=? and"
                      + " id=? and situacao='APPLIED')")
              .params(device, dependency)
              .query(Boolean.class)
              .single()) {
        throw new BusinessException(
            CONFLICT, "DEPENDENCY_PENDING", "Aguarde a confirmação da operação anterior.");
      }
      String state = "APPLIED";
      String result;
      try {
        result = transactions.execute(() -> orders.execute(subject, type, payload));
      } catch (BusinessException error) {
        if (error.kind() == FORBIDDEN) throw error;
        state = error.kind() == CONFLICT ? "CONFLICT" : "REJECTED";
        result =
            json.writeValueAsString(Map.of("code", error.code(), "detail", error.getMessage()));
      } catch (IllegalArgumentException error) {
        state = "REJECTED";
        result =
            json.writeValueAsString(
                Map.of("code", "INVALID_REQUEST", "detail", "Verifique os dados da operação."));
      }
      jdbc.sql(
              "insert into"
                  + " operacao_sincronizacao(dispositivo_id,id,tipo,hash_conteudo,situacao,resultado)"
                  + " values(?,?,?,?,?,?)")
          .params(device, operation, type, hash, state, result)
          .update();
      return new Receipt(operation, state, result);
    });
  }
}
