package com.asagitech.management.platform.api;

import java.util.function.Supplier;

public interface TransactionRunner {
  <T> T execute(Supplier<T> action);
}
