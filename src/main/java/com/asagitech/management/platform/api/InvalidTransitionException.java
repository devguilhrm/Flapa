package com.asagitech.management.platform.api;

public class InvalidTransitionException extends IllegalStateException {
  public InvalidTransitionException(String message) {
    super(message);
  }
}
