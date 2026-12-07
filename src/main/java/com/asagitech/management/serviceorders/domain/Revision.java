package com.asagitech.management.serviceorders.domain;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.platform.api.BusinessException;
import java.util.*;

/** Estado consistente da revisão; respostas e evidências só mudam enquanto rascunho. */
public record Revision(
    UUID id, UUID orderId, UUID checklistVersionId, long version, Status status, String hash) {
  public enum Status {
    DRAFT,
    SEALED
  }

  public Revision {
    Objects.requireNonNull(id);
    Objects.requireNonNull(orderId);
    Objects.requireNonNull(checklistVersionId);
    Objects.requireNonNull(status);
    if (version < 1) throw new IllegalArgumentException("Versão inválida.");
    if (status == Status.SEALED && (hash == null || hash.isBlank())
        || status == Status.DRAFT && hash != null)
      throw new IllegalArgumentException("Estado da revisão incompatível com o hash preservado.");
  }

  public void requireEditable(long expectedVersion) {
    if (status != Status.DRAFT || version != expectedVersion)
      throw new BusinessException(CONFLICT, "VERSION_CONFLICT", "Revisão alterada ou selada.");
  }

  public void validateAnswers(
      long expectedVersion, List<ChecklistCompletion.Item> items, List<Response> responses) {
    requireEditable(expectedVersion);
    var rules = new HashMap<UUID, ChecklistCompletion.Item>();
    items.forEach(item -> rules.put(item.id(), item));
    var seen = new HashSet<UUID>();
    for (var response : responses) {
      if (response.observation() != null && response.observation().length() > 4000)
        throw new IllegalArgumentException("Observação excede 4000 caracteres.");
      var rule = rules.get(response.itemId());
      if (rule == null || !seen.add(response.itemId()) || response.condition() == null)
        throw new BusinessException(INVALID, "INVALID_ITEM", "Item inválido ou repetido no lote.");
      if (response.condition() == ChecklistCompletion.Condition.NOT_APPLICABLE
          && !rule.allowsNotApplicable())
        throw new BusinessException(INVALID, "NOT_APPLICABLE_FORBIDDEN", "O item exige avaliação.");
    }
  }

  public void requireSealable(
      long expectedVersion,
      Map<UUID, List<String>> pending,
      Set<UUID> nonconforming,
      List<Finding> findings) {
    requireEditable(expectedVersion);
    if (!pending.isEmpty())
      throw new BusinessException(INVALID, "PENDING_ITEMS", "Existem itens pendentes.");
    var classified = new HashSet<UUID>();
    var ids = new HashSet<UUID>();
    for (var finding : findings) {
      if (finding == null
          || finding.id() == null
          || !ids.add(finding.id())
          || !nonconforming.contains(finding.itemId())
          || finding.componentId() == null
          || finding.defectTypeId() == null
          || finding.severity() == null
          || !Set.of("LOW", "MEDIUM", "HIGH", "CRITICAL").contains(finding.severity())
          || finding.description() == null
          || finding.description().isBlank())
        throw new BusinessException(
            INVALID, "INVALID_FINDING", "Classifique as não conformidades com dados válidos.");
      classified.add(finding.itemId());
    }
    if (!classified.containsAll(nonconforming))
      throw new BusinessException(
          INVALID, "FINDING_REQUIRED", "Classifique cada resposta não conforme.");
  }

  public void confirm(String contentHash, String intention) {
    if (status != Status.SEALED || !Objects.equals(hash, contentHash))
      throw new BusinessException(
          CONFLICT, "HASH_MISMATCH", "Confirmação não corresponde ao conteúdo selado.");
    if (intention == null || intention.isBlank())
      throw new BusinessException(INVALID, "INTENTION_REQUIRED", "Informe sua concordância.");
  }

  public void requireRectifiable(UUID latestId, String reason) {
    if (reason == null || reason.isBlank() || reason.length() > 4000)
      throw new IllegalArgumentException("Informe o motivo da retificação.");
    if (status != Status.SEALED || !id.equals(latestId))
      throw new BusinessException(
          CONFLICT, "REVISION_CONFLICT", "Retifique a última revisão selada.");
  }

  public record Response(
      UUID itemId, ChecklistCompletion.Condition condition, String observation) {}

  public record Finding(
      UUID id,
      UUID itemId,
      UUID componentId,
      UUID defectTypeId,
      String severity,
      String description) {}
}
