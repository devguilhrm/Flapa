package com.asagitech.management.documents.api;

import java.util.UUID;

/** Identifica o documento já persistido que fundamenta o atendimento da agenda. */
public interface RevisionReports {
  UUID requireAvailable(UUID revisionId);
}
