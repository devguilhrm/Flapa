package com.asagitech.management;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import org.junit.jupiter.api.Test;

class ArchitectureTest {
  @Test
  void catalogDoesNotOwnSeveralBusinessContexts() {
    noClasses().should().resideInAPackage("..catalog..").check(classes);
  }

  @Test
  void businessContextsExistAndPublicApisDoNotExposeInternals() {
    for (String module : java.util.List.of("fleet", "checklists")) {
      org.junit.jupiter.api.Assertions.assertTrue(
          classes.stream()
              .anyMatch(
                  c -> c.getPackageName().startsWith("com.asagitech.management." + module + ".")),
          "Contexto ausente: " + module);
    }
    noClasses()
        .that()
        .resideInAPackage("..api..")
        .should()
        .dependOnClassesThat()
        .resideInAnyPackage("..domain..", "..application..", "..adapters..", "..configuration..")
        .check(classes);
  }

  private final com.tngtech.archunit.core.domain.JavaClasses classes =
      new ClassFileImporter()
          .withImportOption(new ImportOption.DoNotIncludeTests())
          .importPackages("com.asagitech.management");

  @Test
  void domainRemainsIndependentOfFrameworksAndAdapters() {
    noClasses()
        .that()
        .resideInAPackage("..domain..")
        .should()
        .dependOnClassesThat()
        .resideInAnyPackage(
            "org.springframework..",
            "jakarta.persistence..",
            "org.apache.kafka..",
            "java.sql..",
            "javax.sql..",
            "org.apache.pdfbox..",
            "..application..",
            "..adapters..",
            "..configuration..",
            "..http..")
        .check(classes);
  }

  @Test
  void modulesHaveNoDependencyCycles() {
    slices().matching("com.asagitech.management.(*)..").should().beFreeOfCycles().check(classes);
  }

  @Test
  void applicationDoesNotDependOnFrameworksOrAdapters() {
    noClasses()
        .that()
        .resideInAPackage("..application..")
        .should()
        .dependOnClassesThat()
        .resideInAnyPackage(
            "org.springframework..",
            "java.sql..",
            "javax.sql..",
            "org.apache.kafka..",
            "org.apache.pdfbox..",
            "..adapters..",
            "..configuration..",
            "..http..")
        .check(classes);
  }

  @Test
  void modulesUseOnlyPublicContracts() {
    var modules =
        classes.stream()
            .map(c -> c.getPackageName())
            .filter(p -> p.startsWith("com.asagitech.management."))
            .map(p -> p.substring("com.asagitech.management.".length()).split("\\.")[0])
            .collect(java.util.stream.Collectors.toCollection(java.util.TreeSet::new));
    org.junit.jupiter.api.Assertions.assertEquals(
        new java.util.TreeSet<>(
            java.util.List.of(
                "access",
                "fleet",
                "checklists",
                "serviceorders",
                "nonconformities",
                "documents",
                "notifications",
                "synchronization",
                "analytics",
                "scheduling",
                "platform")),
        modules);
    for (String module : modules) {
      String prefix = "com.asagitech.management." + module;
      noClasses()
          .that()
          .resideOutsideOfPackage(prefix + "..")
          .should()
          .dependOnClassesThat()
          .resideInAnyPackage(
              prefix + ".application..",
              prefix + ".domain..",
              prefix + ".adapters..",
              prefix + ".configuration..")
          .check(classes);
    }
  }
}
