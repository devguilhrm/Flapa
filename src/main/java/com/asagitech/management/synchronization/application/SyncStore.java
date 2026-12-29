package com.asagitech.management.synchronization.application;

import com.asagitech.management.synchronization.api.SyncOperations.Receipt;
import com.asagitech.management.synchronization.domain.OfflineOperation;
import java.util.Optional;
import java.util.UUID;

/** Persistência de dispositivo e recibo, sob a transação coordenada pela aplicação. */
public interface SyncStore {
  record StoredReceipt(String hash, Receipt receipt) {}

  void register(UUID actor, UUID device, String description);

  void lockOwner(UUID actor, UUID device);

  Optional<StoredReceipt> find(UUID device, UUID operation);

  boolean applied(UUID device, UUID dependency);

  void save(OfflineOperation operation, Receipt receipt);
}
