package com.asagitech.management.platform.api;

import java.util.UUID;

/** Consulta da identidade declarada usada exclusivamente pelo adaptador MVP sem autenticação. */
public interface DeclaredActorDirectory {
  String activeSubject(UUID userId);
}
