package com.asagitech.management.checklists.domain;

import java.util.*;

/** Publicação congela perguntas e regras; coleções nunca expõem escrita externa. */
public final class ChecklistVersion {
  /** Identidade com comprimentos explícitos, sem ambiguidades de separador. */
  public String publicationFingerprint(UUID modelId, UUID categoryId, String name) {
    var fields = new ArrayList<String>();
    fields.addAll(
        List.of(
            "CHECKLIST-PUBLICATION-1",
            modelId.toString(),
            id.toString(),
            categoryId.toString(),
            name));
    for (var group : groups) {
      fields.addAll(List.of("group", group.id().toString(), group.title()));
      for (var item : group.items()) {
        fields.addAll(
            List.of(
                "item",
                item.id().toString(),
                item.code(),
                item.description(),
                Boolean.toString(item.required()),
                Boolean.toString(item.allowsNotApplicable()),
                Boolean.toString(item.observationRequired()),
                Boolean.toString(item.evidenceRequired())));
        if (item.instruction() != null) fields.addAll(List.of("instruction", item.instruction()));
      }
    }
    return com.asagitech.management.platform.api.CanonicalManifest.from(fields).hash();
  }

  public record Item(
      UUID id,
      String code,
      String description,
      boolean required,
      boolean allowsNotApplicable,
      boolean observationRequired,
      boolean evidenceRequired,
      String instruction) {
    public Item {
      if (instruction != null) {
        instruction = instruction.strip();
        if (instruction.length() > 4000)
          throw new IllegalArgumentException("A instrução do item deve ter até 4000 caracteres.");
        if (instruction.isEmpty()) instruction = null;
      }
    }
  }

  public record Group(UUID id, String title, List<Item> items) {
    public Group {
      items = List.copyOf(items);
    }
  }

  private final UUID id;
  private final List<Group> groups = new ArrayList<>();
  private boolean published;

  public ChecklistVersion(UUID id) {
    this.id = Objects.requireNonNull(id);
  }

  public void addGroup(Group group) {
    if (published) throw new IllegalStateException("Checklist publicado é imutável.");
    if (group == null || group.items().isEmpty() || group.items().size() > 500)
      throw new IllegalArgumentException("Cada grupo precisa de itens.");
    text(group.title());
    for (var item : group.items()) {
      text(item.code());
      if (item.code().strip().length() > 40)
        throw new IllegalArgumentException("Código do item deve ter até 40 caracteres.");
      text(item.description());
    }
    groups.add(group);
  }

  public void publish() {
    if (published) throw new IllegalStateException("Checklist publicado é imutável.");
    if (groups.isEmpty() || groups.size() > 100)
      throw new IllegalArgumentException("Informe grupos do checklist.");
    var codes = new HashSet<String>();
    var ids = new HashSet<UUID>();
    for (var group : groups) {
      if (group.id() == null || !ids.add(group.id()))
        throw new IllegalArgumentException("Grupo inválido ou repetido.");
      for (var item : group.items()) {
        if (item.id() == null || !ids.add(item.id()) || !codes.add(item.code().strip()))
          throw new IllegalArgumentException("Item ou código repetido na versão.");
      }
    }
    published = true;
  }

  public void requireObservationsForNewPublication() {
    if (groups.stream().flatMap(group -> group.items().stream()).anyMatch(item -> !item.observationRequired()))
      throw new IllegalArgumentException("Novas versões devem exigir observação em NC.");
  }

  private void text(String text) {
    if (text == null || text.isBlank() || text.length() > 120)
      throw new IllegalArgumentException("Informe um nome de até 120 caracteres.");
  }

  public UUID id() {
    return id;
  }

  public List<Group> groups() {
    return List.copyOf(groups);
  }
}
