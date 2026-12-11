package com.asagitech.management.platform.http;

import com.asagitech.management.platform.api.BusinessException;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {
  @Override
  protected ResponseEntity<Object> handleServletRequestBindingException(
      org.springframework.web.bind.ServletRequestBindingException error,
      HttpHeaders headers, HttpStatusCode status, WebRequest request) {
    if ("ACTOR_REQUIRED".equals(error.getMessage()))
      return new ResponseEntity<>(new ApiError("ACTOR_REQUIRED",
          "Informe um usuário operacional válido no cabeçalho X-Actor-Id.",
          List.of(new ApiError.FieldError("X-Actor-Id", "Informe um UUID válido."))),
          headers, HttpStatus.BAD_REQUEST);
    return super.handleServletRequestBindingException(error, headers, status, request);
  }
  @ExceptionHandler(BusinessException.class)
  ResponseEntity<ApiError> business(BusinessException error) {
    int status =
        switch (error.kind()) {
          case FORBIDDEN -> 403;
          case NOT_FOUND -> 404;
          case CONFLICT -> 409;
          case INVALID -> 422;
        };
    return ResponseEntity.status(status).body(new ApiError(error.code(), error.getMessage()));
  }

  @ExceptionHandler(IllegalArgumentException.class)
  ResponseEntity<ApiError> invalid(Exception error) {
    return ResponseEntity.unprocessableContent()
        .body(new ApiError("INVALID_REQUEST", "Verifique os dados enviados."));
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  ResponseEntity<ApiError> conflict(DataIntegrityViolationException error) {
    return ResponseEntity.status(409)
        .body(new ApiError("INTEGRITY_CONFLICT", "A operação conflita com os dados existentes."));
  }

  @ExceptionHandler(com.asagitech.management.platform.api.InvalidTransitionException.class)
  ResponseEntity<ApiError> transition(
      com.asagitech.management.platform.api.InvalidTransitionException error) {
    return ResponseEntity.status(409)
        .body(new ApiError("INVALID_STATE", "A operação não é permitida no estado atual."));
  }

  @Override
  protected ResponseEntity<Object> handleMethodArgumentNotValid(
      MethodArgumentNotValidException error,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    var fields =
        error.getBindingResult().getFieldErrors().stream()
            .map(e -> new ApiError.FieldError(e.getField(), e.getDefaultMessage()))
            .toList();
    return new ResponseEntity<>(
        new ApiError("INVALID_REQUEST", "Verifique os dados enviados.", fields),
        headers,
        HttpStatus.UNPROCESSABLE_CONTENT);
  }

  @Override
  protected ResponseEntity<Object> handleExceptionInternal(
      Exception error,
      Object body,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    String code =
        switch (status.value()) {
          case 404 -> "NOT_FOUND";
          case 405 -> "METHOD_NOT_ALLOWED";
          case 413 -> "PAYLOAD_TOO_LARGE";
          case 415 -> "UNSUPPORTED_MEDIA_TYPE";
          default -> status.is5xxServerError() ? "INTERNAL_ERROR" : "INVALID_REQUEST";
        };
    List<ApiError.FieldError> fields = List.of();
    if (error
        instanceof
        org.springframework.web.method.annotation.MethodArgumentTypeMismatchException mismatch)
      fields = List.of(new ApiError.FieldError(mismatch.getName(), "Formato inválido."));
    if (error
        instanceof org.springframework.web.bind.MissingServletRequestParameterException missing)
      fields = List.of(new ApiError.FieldError(missing.getParameterName(), "Campo obrigatório."));
    return new ResponseEntity<>(
        new ApiError(code, "Não foi possível processar a solicitação.", fields), headers, status);
  }

  @ExceptionHandler(Exception.class)
  ResponseEntity<ApiError> unexpected(Exception error) {
    org.slf4j.LoggerFactory.getLogger(ApiExceptionHandler.class)
        .error("Falha ao processar solicitação", error);
    return ResponseEntity.internalServerError()
        .body(new ApiError("INTERNAL_ERROR", "Não foi possível processar a solicitação."));
  }
}
