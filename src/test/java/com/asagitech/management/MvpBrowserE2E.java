package com.asagitech.management;

import static org.junit.jupiter.api.Assertions.*;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.*;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.*;

/** Execução explícita: -Dit.test=MvpBrowserE2E; não substitui a suíte verify padrão. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {"app.mvp.bootstrap.enabled=true", "app.notifications.enabled=false"})
@ActiveProfiles("mvp-no-auth")
class MvpBrowserE2E {
  static final EmbeddedPostgres DATABASE;
  static {
    try { DATABASE = EmbeddedPostgres.builder().start(); }
    catch (IOException error) { throw new ExceptionInInitializerError(error); }
  }
  @DynamicPropertySource static void database(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", () -> DATABASE.getJdbcUrl("postgres", "postgres"));
    registry.add("spring.datasource.username", () -> "postgres");
    registry.add("spring.datasource.password", () -> "");
  }
  @LocalServerPort int port;
  @org.springframework.beans.factory.annotation.Autowired org.springframework.jdbc.core.simple.JdbcClient jdbc;
  @AfterAll static void close() throws IOException { DATABASE.close(); }
  @Test void operationalFrontendUsesRealBackendAndDatabase() throws Exception {
    // Referência isolada para exercitar a transferência pela interface nas duas frentes.
    jdbc.sql("insert into frente_trabalho(id,codigo,nome) values(?,?,?) on conflict do nothing")
        .params(java.util.UUID.fromString("00000000-0000-0000-0000-000000000504"),
            "E2E", "Frente E2E destino").update();
    jdbc.sql("insert into usuario_frente(usuario_id,frente_trabalho_id) values(?,?) on conflict do nothing")
        .params(java.util.UUID.fromString("00000000-0000-0000-0000-000000000501"),
            java.util.UUID.fromString("00000000-0000-0000-0000-000000000504")).update();
    Files.createDirectories(Path.of("target/e2e"));
    javax.imageio.ImageIO.write(
        new java.awt.image.BufferedImage(2, 2, java.awt.image.BufferedImage.TYPE_INT_RGB),
        "png",
        Path.of("target/e2e/evidence.png").toFile());
    Process process = new ProcessBuilder(System.getProperty("e2e.node", "node"),
        "e2e/operational-flow.mjs", "http://127.0.0.1:" + port)
        .directory(Path.of("frontend").toFile()).redirectErrorStream(true)
        .redirectOutput(Path.of("target/e2e/node.log").toFile()).start();
    try {
      assertTrue(process.waitFor(180, TimeUnit.SECONDS), "Fluxo de navegador excedeu 180 segundos.");
      assertEquals(0, process.exitValue(), "O fluxo de navegador falhou; consulte o log e as capturas em target/e2e.");
    } finally { if (process.isAlive()) process.destroyForcibly(); }
  }
}
