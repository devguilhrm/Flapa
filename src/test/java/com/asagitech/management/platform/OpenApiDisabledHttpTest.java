package com.asagitech.management.platform;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
    properties = {"springdoc.api-docs.enabled=false", "springdoc.swagger-ui.enabled=false"})
@AutoConfigureMockMvc
@ActiveProfiles("base")
class OpenApiDisabledHttpTest {
  @Autowired MockMvc http;

  @Test
  void disablesDocumentationWithoutChangingHealthOrBusinessProtection() throws Exception {
    http.perform(get("/v3/api-docs")).andExpect(status().isNotFound());
    http.perform(get("/swagger-ui.html")).andExpect(status().isNotFound());
    http.perform(get("/api/v1/health")).andExpect(status().isOk());
    http.perform(get("/api/v1/service-orders")).andExpect(status().isForbidden());
  }
}
