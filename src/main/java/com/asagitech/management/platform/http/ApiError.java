package com.asagitech.management.platform.http;

import java.util.List;

public record ApiError(String code, String detail, List<FieldError> fieldErrors) {
  public record FieldError(String field, String message) {}

  public ApiError(String code, String detail) {
    this(code, detail, List.of());
  }
}
