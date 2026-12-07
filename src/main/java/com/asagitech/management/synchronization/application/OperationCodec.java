package com.asagitech.management.synchronization.application;

import java.util.UUID;

/** Preserva a serialização e a identidade binária do protocolo offline v1. */
public interface OperationCodec {
  String hash(String type, String payload, UUID dependency);

  String failure(String code, String detail);
}
