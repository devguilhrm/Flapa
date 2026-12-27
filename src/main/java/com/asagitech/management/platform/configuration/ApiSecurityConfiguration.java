package com.asagitech.management.platform.configuration;

import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@Profile("!base & !mvp-no-auth")
public class ApiSecurityConfiguration {
  @Bean
  SecurityFilterChain apiSecurity(
      HttpSecurity http, com.asagitech.management.platform.http.ApiSecurityErrors errors)
      throws Exception {
    return http.exceptionHandling(
            handler -> handler.authenticationEntryPoint(errors).accessDeniedHandler(errors))
        .sessionManagement(
            session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .csrf(csrf -> csrf.disable())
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
                    .requestMatchers(HttpMethod.GET, "/api/v1/schedule", "/api/v1/schedule/**")
                    .hasAuthority("SCOPE_orders:read")
                    .requestMatchers(HttpMethod.POST, "/api/v1/schedule", "/api/v1/schedule/**")
                    .hasAuthority("SCOPE_orders:write")
                    .requestMatchers(
                        HttpMethod.GET,
                        "/api/v1/reports/**",
                        "/api/v1/indicators/**",
                        "/api/v1/notifications/**")
                    .hasAuthority("SCOPE_orders:read")
                    .requestMatchers(HttpMethod.POST, "/api/v1/indicators/radar/records")
                    .hasAuthority("SCOPE_maintenance:supervise")
                    .requestMatchers(HttpMethod.POST, "/api/v1/reports/**")
                    .hasAuthority("SCOPE_orders:write")
                    .requestMatchers(HttpMethod.POST, "/api/v1/notifications/*/read", "/api/v1/notifications/preferences")
                    .hasAuthority("SCOPE_orders:read")
                    .requestMatchers(HttpMethod.GET, "/api/v1/catalog/**")
                    .hasAuthority("SCOPE_orders:read")
                    .requestMatchers("/api/v1/catalog/**")
                    .hasAuthority("SCOPE_catalog:write")
                    .requestMatchers("/api/v1/sync/**")
                    .hasAuthority("SCOPE_orders:write")
                    .requestMatchers(HttpMethod.GET, "/api/v1/nonconformities/**")
                    .hasAuthority("SCOPE_orders:read")
                    .requestMatchers(
                        "/api/v1/nonconformities/*/assign", "/api/v1/nonconformities/*/review",
                        "/api/v1/nonconformities/*/reinspections")
                    .hasAuthority("SCOPE_maintenance:supervise")
                    .requestMatchers("/api/v1/nonconformities/*/submit")
                    .hasAuthority("SCOPE_maintenance:write")
                    .requestMatchers(HttpMethod.POST,"/api/v1/service-orders/revisions/*/release-decisions")
                    .hasAuthority("SCOPE_maintenance:supervise")
                    .requestMatchers(
                        HttpMethod.GET, "/api/v1/service-orders", "/api/v1/service-orders/**")
                    .hasAuthority("SCOPE_orders:read")
                    .requestMatchers(
                        HttpMethod.POST, "/api/v1/service-orders", "/api/v1/service-orders/**")
                    .hasAuthority("SCOPE_orders:write")
                    .anyRequest()
                    .denyAll())
        .oauth2ResourceServer(
            server ->
                server.authenticationEntryPoint(errors).accessDeniedHandler(errors).jwt(jwt -> {}))
        .build();
  }
}
