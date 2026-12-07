package com.asagitech.management;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import org.junit.jupiter.api.Test;

class ArchitectureTest {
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
        .resideInAnyPackage("org.springframework..", "..adapters..", "..configuration..")
        .check(classes);
  }

  @Test
  void modulesUseOnlyPublicContracts() {
    for (String module :
        java.util.List.of(
            "access",
            "catalog",
            "serviceorders",
            "nonconformities",
            "documents",
            "notifications",
            "synchronization",
            "analytics",
            "scheduling",
            "platform")) {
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
          .allowEmptyShould(true)
          .check(classes);
    }
  }
}
