package com.asagitech.management.platform.http;

import com.asagitech.management.platform.api.DeclaredActorDirectory;
import com.asagitech.management.platform.api.HttpActor;
import java.util.UUID;
import org.springframework.core.MethodParameter;
import org.springframework.core.env.Environment;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.ServletRequestBindingException;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.*;
import org.springframework.web.bind.support.WebDataBinderFactory;

public class HttpActorResolver implements HandlerMethodArgumentResolver {
  private final boolean declaredMode;
  private final DeclaredActorDirectory directory;
  public HttpActorResolver(Environment environment, DeclaredActorDirectory directory) {
    declaredMode = environment.matchesProfiles("mvp-no-auth");
    this.directory = directory;
  }
  public boolean supportsParameter(MethodParameter parameter) {
    return parameter.getParameterType() == HttpActor.class;
  }
  public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer container,
      NativeWebRequest request, WebDataBinderFactory binder) throws Exception {
    if (declaredMode) {
      String header = request.getHeader("X-Actor-Id");
      UUID id;
      try { id = UUID.fromString(header == null ? "" : header); }
      catch (IllegalArgumentException error) {
        throw new ServletRequestBindingException("ACTOR_REQUIRED");
      }
      return new HttpActor(directory.activeSubject(id));
    }
    var authentication = SecurityContextHolder.getContext().getAuthentication();
    if (authentication != null && authentication.getPrincipal() instanceof Jwt jwt)
      return new HttpActor(jwt.getSubject());
    throw new org.springframework.security.authentication.AuthenticationCredentialsNotFoundException(
        "Autenticação necessária.");
  }
}
