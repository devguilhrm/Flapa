package com.asagitech.management.synchronization.application;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.*;
import com.asagitech.management.serviceorders.api.OrderOperationExecutor;
import com.asagitech.management.synchronization.api.SyncOperations.Receipt;
import java.util.*;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;

class SyncServiceTest {
  private final UUID device = new UUID(0, 1), operation = new UUID(0, 2);
  private final SyncStore store = mock(SyncStore.class);
  private final AccessPolicy access = mock(AccessPolicy.class);
  private final OrderOperationExecutor orders = mock(OrderOperationExecutor.class);
  private final OperationCodec codec = mock(OperationCodec.class);
  private final TransactionRunner transactions =
      new TransactionRunner() {
        public <T> T execute(Supplier<T> action) {
          return action.get();
        }
      };

  private SyncService service() {
    when(codec.hash("OPEN_ORDER", "{}", null)).thenReturn("hash");
    return new SyncService(store, access, orders, transactions, codec, mock(EventOutbox.class));
  }

  @Test
  void lostAcknowledgementReplaysWithoutExecutingAgain() {
    var receipt = new Receipt(operation, "APPLIED", "resultado");
    when(store.find(device, operation))
        .thenReturn(Optional.of(new SyncStore.StoredReceipt("hash", receipt)));
    assertEquals(receipt, service().apply("ator", device, operation, null, "OPEN_ORDER", "{}"));
    verify(orders).authorizeReplay("ator", "OPEN_ORDER", "{}");
    verify(orders, never()).execute(any(), any(), any());
    verify(store, never()).save(any(), any());
  }

  @Test
  void replayRevalidatesAuthorization() {
    when(store.find(device, operation))
        .thenReturn(
            Optional.of(
                new SyncStore.StoredReceipt(
                    "hash", new Receipt(operation, "APPLIED", "resultado"))));
    doThrow(
            new BusinessException(
                BusinessException.Kind.FORBIDDEN, "FRONT_FORBIDDEN", "Sem acesso"))
        .when(orders)
        .authorizeReplay("ator", "OPEN_ORDER", "{}");
    assertThrows(
        BusinessException.class,
        () -> service().apply("ator", device, operation, null, "OPEN_ORDER", "{}"));
  }

  @Test
  void businessConflictPersistsReceipt() {
    when(orders.execute("ator", "OPEN_ORDER", "{}"))
        .thenThrow(
            new BusinessException(
                BusinessException.Kind.CONFLICT, "VERSION_CONFLICT", "Versão antiga"));
    var receipt = service().apply("ator", device, operation, null, "OPEN_ORDER", "{}");
    assertEquals("CONFLICT", receipt.state());
    verify(store).save(any(), eq(receipt));
  }

  @Test
  void technicalFailureDoesNotAcknowledgeAndAllowsRetry() {
    when(orders.execute("ator", "OPEN_ORDER", "{}"))
        .thenThrow(new IllegalStateException("Banco indisponível"));
    assertThrows(
        IllegalStateException.class,
        () -> service().apply("ator", device, operation, null, "OPEN_ORDER", "{}"));
    verify(store, never()).save(any(), any());
  }
}
