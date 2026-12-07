package com.asagitech.management.platform.api;

public class BusinessException extends RuntimeException {
  public enum Kind {
    FORBIDDEN,
    NOT_FOUND,
    CONFLICT,
    INVALID
  }

  private final Kind kind;
  private final String code;

  public BusinessException(Kind kind, String code, String message) {
    super(message);
    this.kind = kind;
    this.code = code;
  }

  public Kind kind() {
    return kind;
  }

  public String code() {
    return code;
  }
}
