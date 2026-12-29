package com.asagitech.management.serviceorders.domain;

import static org.junit.jupiter.api.Assertions.*;

import com.asagitech.management.platform.api.BusinessException;
import java.util.*;
import org.junit.jupiter.api.Test;

class RevisionTest {
  @Test
  void rejectsSealedRevisionWithoutPreservedHash() {
    assertThrows(
        IllegalArgumentException.class,
        () ->
            new Revision(
                new UUID(0, 1), new UUID(0, 2), new UUID(0, 3), 2, Revision.Status.SEALED, null));
    assertThrows(
        IllegalArgumentException.class,
        () ->
            new Revision(
                new UUID(0, 1), new UUID(0, 2), new UUID(0, 3), 1, Revision.Status.DRAFT, "hash"));
  }

  private final UUID item = new UUID(0, 4);

  private Revision revision(Revision.Status status) {
    return new Revision(
        new UUID(0, 1),
        new UUID(0, 2),
        new UUID(0, 3),
        2,
        status,
        status == Revision.Status.SEALED ? "hash" : null);
  }

  private final List<ChecklistCompletion.Item> items =
      List.of(new ChecklistCompletion.Item(new UUID(0, 4), true, false, true, true));

  @Test
  void rejectsStaleOrSealedChanges() {
    assertEquals(
        "VERSION_CONFLICT",
        assertThrows(
                BusinessException.class, () -> revision(Revision.Status.DRAFT).requireEditable(1))
            .code());
    assertThrows(
        BusinessException.class, () -> revision(Revision.Status.SEALED).requireEditable(2));
  }

  @Test
  void validatesEntireBatchBeforeWriting() {
    var model = revision(Revision.Status.DRAFT);
    var valid = new Revision.Response(item, ChecklistCompletion.Condition.CONFORMING, "");
    assertDoesNotThrow(() -> model.validateAnswers(2, items, List.of(valid)));
    assertEquals(
        "INVALID_ITEM",
        assertThrows(
                BusinessException.class,
                () -> model.validateAnswers(2, items, List.of(valid, valid)))
            .code());
    assertEquals(2, model.version());
    assertThrows(
        BusinessException.class,
        () ->
            model.validateAnswers(
                2,
                items,
                List.of(
                    new Revision.Response(
                        new UUID(0, 99), ChecklistCompletion.Condition.CONFORMING, ""))));
  }

  @Test
  void rejectsForbiddenNotApplicable() {
    assertEquals(
        "NOT_APPLICABLE_FORBIDDEN",
        assertThrows(
                BusinessException.class,
                () ->
                    revision(Revision.Status.DRAFT)
                        .validateAnswers(
                            2,
                            items,
                            List.of(
                                new Revision.Response(
                                    item, ChecklistCompletion.Condition.NOT_APPLICABLE, ""))))
            .code());
  }

  @Test
  void sealRequiresEvidenceAndClassification() {
    var model = revision(Revision.Status.DRAFT);
    assertEquals(
        "PENDING_ITEMS",
        assertThrows(
                BusinessException.class,
                () ->
                    model.requireSealable(
                        2, Map.of(item, List.of("EVIDENCE_REQUIRED")), Set.of(item), List.of()))
            .code());
    assertEquals(
        "FINDING_REQUIRED",
        assertThrows(
                BusinessException.class,
                () -> model.requireSealable(2, Map.of(), Set.of(item), List.of()))
            .code());
    var finding =
        new Revision.Finding(
            new UUID(0, 5), item, new UUID(0, 6), new UUID(0, 7), "HIGH", "Vazamento");
    assertDoesNotThrow(() -> model.requireSealable(2, Map.of(), Set.of(item), List.of(finding)));
    assertThrows(
        BusinessException.class,
        () -> model.requireSealable(2, Map.of(), Set.of(item), List.of(finding, finding)));
  }

  @Test
  void confirmationAndRectificationPreserveOriginal() {
    var model = revision(Revision.Status.SEALED);
    assertDoesNotThrow(() -> model.confirm("hash", "Confirmo"));
    assertThrows(BusinessException.class, () -> model.confirm("outro", "Confirmo"));
    assertThrows(BusinessException.class, () -> model.confirm("hash", " "));
    assertDoesNotThrow(() -> model.requireRectifiable(model.id(), "Correção"));
    assertThrows(
        BusinessException.class, () -> model.requireRectifiable(new UUID(0, 9), "Correção"));
    assertEquals(Revision.Status.SEALED, model.status());
  }
}
