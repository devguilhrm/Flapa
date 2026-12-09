package com.asagitech.management.platform.http;

import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
public class ApiSecurityErrors implements AuthenticationEntryPoint, AccessDeniedHandler {
  private final ObjectMapper json;

  public ApiSecurityErrors(ObjectMapper json) {
    this.json = json;
  }

  @Override
  public void commence(
      HttpServletRequest request, HttpServletResponse response, AuthenticationException error)
      throws IOException {
    response.setHeader("WWW-Authenticate", "Bearer");
    write(
        response,
        401,
        new ApiError("UNAUTHENTICATED", "Autenticação necessária ou token inválido."));
  }

  @Override
  public void handle(
      HttpServletRequest request, HttpServletResponse response, AccessDeniedException error)
      throws IOException {
    write(response, 403, new ApiError("FORBIDDEN", "Acesso não permitido."));
  }

  private void write(HttpServletResponse response, int status, ApiError error) throws IOException {
    response.setStatus(status);
    response.setContentType("application/json");
    response.setCharacterEncoding("UTF-8");
    json.writeValue(response.getOutputStream(), error);
  }
}
