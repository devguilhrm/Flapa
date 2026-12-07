package com.asagitech.management.platform.configuration;

import com.asagitech.management.platform.api.TransactionRunner;
import java.util.function.Supplier;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

@Component
@Profile("!base")
public class DatabaseTransactions implements TransactionRunner {
  private final TransactionTemplate transactions;

  public DatabaseTransactions(PlatformTransactionManager manager) {
    transactions = new TransactionTemplate(manager);
    transactions.setPropagationBehavior(TransactionDefinition.PROPAGATION_NESTED);
  }

  @Override
  public <T> T execute(Supplier<T> action) {
    return transactions.execute(status -> action.get());
  }
}
