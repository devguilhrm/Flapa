package com.asagitech.management.documents.application;

import java.util.*;

public interface ReportRepository {

  record Report(UUID id, UUID revisionId, String template, String hash, byte[] content) {}

  com.asagitech.management.serviceorders.api.DocumentSource.Snapshot source(UUID revisionId);

  Optional<Report> findForRevision(UUID revisionId, String template);

  Report find(UUID id);

  Report save(Report report);
}
