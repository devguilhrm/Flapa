package com.asagitech.management.access.adapters.out.persistence;

import com.asagitech.management.platform.api.DeclaredActorDirectory;
import com.asagitech.management.platform.api.BusinessException;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!base")
public class JdbcDeclaredActorDirectory implements DeclaredActorDirectory {
  private final JdbcClient jdbc;
  public JdbcDeclaredActorDirectory(JdbcClient jdbc) { this.jdbc = jdbc; }
  public String activeSubject(UUID userId) {
    return jdbc.sql("select identidade_externa from usuario where id = ? and ativo")
        .param(userId).query(String.class).optional()
        .orElseThrow(() -> new BusinessException(BusinessException.Kind.FORBIDDEN,
            "USER_INACTIVE", "Usuário inexistente ou inativo."));
  }
}
