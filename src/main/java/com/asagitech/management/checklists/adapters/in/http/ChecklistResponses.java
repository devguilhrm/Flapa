package com.asagitech.management.checklists.adapters.in.http;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.*;

public final class ChecklistResponses {
  private ChecklistResponses() {}

  public record CatalogSummary(UUID id, UUID modelId, UUID categoryId, String categoryName,
      String name, int number, String status, UUID publishedById, java.time.Instant publishedAt) {}
  public record CatalogVersion(UUID id, UUID modelId, UUID categoryId, String categoryName,
      String name, int number, String status, UUID publishedById, java.time.Instant publishedAt,
      List<CatalogGroup> groups) {}
  public record CatalogGroup(UUID id, String title, List<CatalogItem> items) {}
  public record CatalogItem(UUID id, UUID groupId, String code, String description, boolean required,
      boolean allowsNotApplicable, boolean observationRequired, boolean evidenceRequired,
      String instruction) {}

  @Schema(name = "ChecklistsSummary")
  public record Summary(UUID id, int number, String name) {}

  @Schema(name = "ChecklistsDetails")
  public record Details(UUID id, int number, String name, List<Item> items) {}

  @Schema(name = "ChecklistsItem")
  public record Item(
      UUID id,
      String groupTitle,
      String code,
      String description,
      boolean required,
      boolean allowsNotApplicable,
      boolean observationRequired,
      boolean evidenceRequired,
      String instruction) {}
}
