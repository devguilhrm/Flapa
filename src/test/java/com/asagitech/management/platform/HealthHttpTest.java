package com.asagitech.management.platform;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("base")
class HealthHttpTest {
  @Autowired MockMvc http;

  @Test
  void reportsProcessAvailability() throws Exception {
    http.perform(get("/api/v1/health"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.situacao").value("disponivel"));
  }

  @Test
  void deniesUnconfiguredBusinessRoutes() throws Exception {
    http.perform(get("/api/v1/service-orders")).andExpect(status().isForbidden());
  }
}
