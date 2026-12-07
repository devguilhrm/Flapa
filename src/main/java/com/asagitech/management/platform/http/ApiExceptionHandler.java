package com.asagitech.management.platform.http;

import com.asagitech.management.platform.api.BusinessException;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

@RestControllerAdvice
public class ApiExceptionHandler {
  @ExceptionHandler(BusinessException.class)
  ResponseEntity<?> business(BusinessException error) {
    int status =
        switch (error.kind()) {
          case FORBIDDEN -> 403;
          case NOT_FOUND -> 404;
          case CONFLICT -> 409;
          case INVALID -> 422;
        };
    return ResponseEntity.status(status)
        .body(Map.of("code", error.code(), "detail", error.getMessage()));
  }

  @ExceptionHandler({IllegalArgumentException.class, MethodArgumentNotValidException.class})
  ResponseEntity<?> invalid(Exception error) {
    return ResponseEntity.unprocessableContent()
        .body(Map.of("code", "INVALID_REQUEST", "detail", "Verifique os dados enviados."));
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  ResponseEntity<?> conflict(DataIntegrityViolationException error) {
    return ResponseEntity.status(409)
        .body(
            Map.of(
                "code",
                "INTEGRITY_CONFLICT",
                "detail",
                "A operação conflita com os dados existentes."));
  }

  @ExceptionHandler(com.asagitech.management.platform.api.InvalidTransitionException.class)
  ResponseEntity<?> transition(
      com.asagitech.management.platform.api.InvalidTransitionException error) {
    return ResponseEntity.status(409)
        .body(
            Map.of(
                "code", "INVALID_STATE", "detail", "A operação não é permitida no estado atual."));
  }
}
