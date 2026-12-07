package com.asagitech.management.serviceorders.api;

import java.util.UUID;

/** Valida atendimento sem expor o agregado ou tabelas internas à Agenda. */
public interface OrderScheduling {
  void requireExecuted(UUID orderId, UUID equipmentId, UUID historicalFront);
}
