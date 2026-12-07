package com.asagitech.management.documents.application;

import com.asagitech.management.platform.api.CanonicalManifest;
import java.util.*;

public interface ReportRepository {
  record Source(UUID revisionId, UUID workFrontId, CanonicalManifest manifest, boolean confirmed) {}

  record Report(UUID id, UUID revisionId, String template, String hash, byte[] content) {}

  Source source(UUID revisionId);

  Optional<Report> findForRevision(UUID revisionId, String template);

  Report find(UUID id);

  Report save(Report report);
}
