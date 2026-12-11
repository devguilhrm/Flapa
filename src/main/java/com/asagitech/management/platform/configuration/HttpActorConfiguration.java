package com.asagitech.management.platform.configuration;

import com.asagitech.management.platform.api.DeclaredActorDirectory;
import com.asagitech.management.platform.http.HttpActorResolver;
import java.util.List;
import org.springframework.context.annotation.*;
import org.springframework.core.env.Environment;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@Profile("!base")
public class HttpActorConfiguration implements WebMvcConfigurer {
  private final HttpActorResolver resolver;
  public HttpActorConfiguration(Environment environment, DeclaredActorDirectory directory) {
    resolver = new HttpActorResolver(environment, directory);
  }
  public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
    resolvers.add(resolver);
  }
}
