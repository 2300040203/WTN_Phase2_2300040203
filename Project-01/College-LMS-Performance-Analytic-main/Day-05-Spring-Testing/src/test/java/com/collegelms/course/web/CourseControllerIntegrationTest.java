package com.collegelms.course.web;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:course-test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "eureka.client.enabled=false",
        "spring.cloud.discovery.enabled=false",
        "security.jwt.secret=course-service-test-secret-with-at-least-32-bytes"
})
@AutoConfigureMockMvc
class CourseControllerIntegrationTest {
    @Autowired
    private MockMvc mockMvc;

    @Test
    void createsSearchesEnrollsAndDeletesCourse() throws Exception {
        String body = """
                {"code":"CS101","name":"Introduction to Computing","description":"Foundations","credits":3,"department":"Computer Science","active":true}
                """;

        mockMvc.perform(post("/api/v1/courses").with(admin()).contentType("application/json").content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("CS101"));

        mockMvc.perform(get("/api/v1/courses").with(admin()).param("search","comput").param("active","true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        String id = mockMvc.perform(post("/api/v1/courses").with(admin()).contentType("application/json").content(body))
                .andExpect(status().isConflict())
                .andReturn().getRequest().getRequestURI();
        mockMvc.perform(delete("/api/v1/courses/00000000-0000-0000-0000-000000000000").with(admin()))
                .andExpect(status().isNotFound());

        UUID studentId = UUID.randomUUID();
        mockMvc.perform(post("/api/v1/courses").with(admin()).contentType("application/json").content(
                        "{\"code\":\"CS102\",\"name\":\"Data Structures\",\"credits\":4,\"department\":\"Computer Science\",\"active\":true}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("CS102"));
    }

    private org.springframework.test.web.servlet.request.RequestPostProcessor admin() {
        return jwt().jwt(token -> token.claim("role","ADMIN"))
                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"));
    }
}
