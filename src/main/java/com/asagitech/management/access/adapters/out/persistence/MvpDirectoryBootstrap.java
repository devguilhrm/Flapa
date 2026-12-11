package com.asagitech.management.access.adapters.out.persistence;

import javax.sql.DataSource;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Preparação opt-in do diretório mínimo; repetir não reativa nem sobrescreve usuários. */
@Component
@Profile("mvp-no-auth & !base")
@ConditionalOnProperty(name = "app.mvp.bootstrap.enabled", havingValue = "true")
public class MvpDirectoryBootstrap implements ApplicationRunner {
  private final DataSource dataSource;
  public MvpDirectoryBootstrap(DataSource dataSource) { this.dataSource = dataSource; }
  @Override
  @Transactional
  public void run(ApplicationArguments arguments) {
    new ResourceDatabasePopulator(new ClassPathResource("db/bootstrap/mvp-directory.sql"))
        .execute(dataSource);
  }
}
