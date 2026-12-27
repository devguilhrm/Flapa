package com.asagitech.management.nonconformities.api;
import java.util.UUID;

/** Leitura das classificações ligadas à revisão corrente, sem escrita fora de Tratamento. */
public interface InspectionOutcome {
  record Outcome(UUID nonconformityId,String severity) {}
  Outcome forOrder(UUID orderId);
}
