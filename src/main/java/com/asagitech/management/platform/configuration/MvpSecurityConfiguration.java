package com.asagitech.management.platform.configuration;

import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@Profile("mvp-no-auth & !base")
public class MvpSecurityConfiguration {
  @Bean
  org.springframework.web.cors.CorsConfigurationSource mvpCors(
      @org.springframework.beans.factory.annotation.Value("${app.http.allowed-origins:}") String origins) {
    var cors = new org.springframework.web.cors.CorsConfiguration();
    cors.setAllowedOrigins(java.util.Arrays.stream(origins.split(","))
        .map(String::strip).filter(origin -> !origin.isEmpty()).toList());
    cors.setAllowedMethods(java.util.List.of("GET", "POST", "OPTIONS"));
    cors.setAllowedHeaders(java.util.List.of("X-Actor-Id", "Content-Type", "Accept"));
    cors.setExposedHeaders(java.util.List.of("X-Total-Count", "X-Unread-Count", "X-Limit", "X-Offset", "X-Has-Next", "Content-Disposition"));
    cors.setAllowCredentials(false);
    var source = new org.springframework.web.cors.UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/**", cors);
    return source;
  }

  @Bean
  SecurityFilterChain mvpSecurity(HttpSecurity http,
      org.springframework.web.cors.CorsConfigurationSource mvpCors) throws Exception {
    return http.cors(cors -> cors.configurationSource(mvpCors))
        .csrf(csrf -> csrf.disable())
        .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(rules -> rules.anyRequest().permitAll()).build();
  }
}
