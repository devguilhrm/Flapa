package com.asagitech.management.synchronization.application;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.*;
import com.asagitech.management.serviceorders.api.OrderOperationExecutor;
import com.asagitech.management.synchronization.api.SyncOperations;
import com.asagitech.management.synchronization.domain.OfflineOperation;
import java.util.UUID;

/** Coordena replay autorizado, dependências e recibo durável; falhas técnicas permitem retry. */
public class SyncService implements SyncOperations {
  private final SyncStore store;
  private final AccessPolicy access;
  private final OrderOperationExecutor orders;
  private final TransactionRunner transactions;
  private final OperationCodec codec;

  public SyncService(
      SyncStore store,
      AccessPolicy access,
      OrderOperationExecutor orders,
      TransactionRunner transactions,
      OperationCodec codec) {
    this.store = store;
    this.access = access;
    this.orders = orders;
    this.transactions = transactions;
    this.codec = codec;
  }

  @Override
  public void register(String subject, UUID device, String description) {
    transactions.execute(
        () -> {
          UUID actor = access.actor(subject);
          store.register(actor, device, description);
          store.lockOwner(actor, device);
          return null;
        });
  }

  @Override
  public Receipt apply(
      String subject, UUID device, UUID operation, UUID dependency, String type, String payload) {
    var command =
        new OfflineOperation(
            operation, device, dependency, type, payload, codec.hash(type, payload, dependency));
    return transactions.execute(
        () -> {
          store.lockOwner(access.actor(subject), device);
          var previous = store.find(device, operation);
          if (previous.isPresent()) {
            command.requireSameContent(previous.get().hash());
            var receipt = previous.get().receipt();
            if (receipt.state().equals("APPLIED")) orders.authorizeReplay(subject, type, payload);
            return receipt;
          }
          command.requireDependency(dependency == null || store.applied(device, dependency));
          String state = "APPLIED";
          String result;
          try {
            // O savepoint desfaz o comando rejeitado sem perder o recibo na transação externa.
            result = transactions.execute(() -> orders.execute(subject, type, payload));
          } catch (BusinessException error) {
            if (error.kind() == FORBIDDEN) throw error;
            state = error.kind() == CONFLICT ? "CONFLICT" : "REJECTED";
            result = codec.failure(error.code(), error.getMessage());
          } catch (IllegalArgumentException error) {
            state = "REJECTED";
            result = codec.failure("INVALID_REQUEST", "Verifique os dados da operação.");
          }
          var receipt = new Receipt(operation, state, result);
          store.save(command, receipt);
          return receipt;
        });
  }
}
