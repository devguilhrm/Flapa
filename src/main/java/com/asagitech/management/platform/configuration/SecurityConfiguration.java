package com.asagitech.management.platform.configuration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@Profile("base")
public class SecurityConfiguration {
  @Bean
  SecurityFilterChain securityFilterChain(
      HttpSecurity http, com.asagitech.management.platform.http.ApiSecurityErrors errors)
      throws Exception {
    return http.exceptionHandling(
            handler ->
                handler
                    .authenticationEntryPoint(
                        (request, response, error) ->
                            errors.handle(
                                request,
                                response,
                                new org.springframework.security.access.AccessDeniedException(
                                    "Base profile")))
                    .accessDeniedHandler(errors))
        .authorizeHttpRequests(
            rules ->
                rules
                    .requestMatchers("/api/v1/health")
                    .permitAll()
                    .requestMatchers(
                        HttpMethod.GET,
                        "/swagger-ui.html",
                        "/swagger-ui/**",
                        "/v3/api-docs",
                        "/v3/api-docs/**",
                        "/v3/api-docs.yaml")
                    .permitAll()
                    .anyRequest()
                    .denyAll())
        .build();
  }
}
