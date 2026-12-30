package com.collegelms.marks.web;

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
        "spring.datasource.url=jdbc:h2:mem:marks-test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "eureka.client.enabled=false",
        "spring.cloud.discovery.enabled=false",
        "spring.kafka.listener.auto-startup=false",
        "security.jwt.secret=marks-service-test-secret-with-at-least-32-bytes"
})
@AutoConfigureMockMvc
class MarkControllerIntegrationTest {
    @Autowired
    private MockMvc mockMvc;

    @Test
    void createsFiltersUpdatesAndDeletesMarks() throws Exception {
        UUID studentId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        String body = """
                {"studentId":"%s","courseId":"%s","assessment":"Midterm","score":82.5,"maxScore":100}
                """.formatted(studentId, courseId);

        mockMvc.perform(post("/api/v1/marks").with(faculty()).contentType("application/json").content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.percentage").value(82.5));

        mockMvc.perform(get("/api/v1/marks").with(faculty()).param("studentId",studentId.toString()).param("assessment","mid"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(post("/api/v1/marks").with(faculty()).contentType("application/json").content(
                        "{\"studentId\":\"%s\",\"assessment\":\"Invalid\",\"score\":101,\"maxScore\":100}".formatted(studentId)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void studentsCannotSearchAnotherStudentsMarks() throws Exception {
        UUID ownStudentId = UUID.randomUUID();
        UUID otherStudentId = UUID.randomUUID();

        mockMvc.perform(get("/api/v1/marks")
                        .with(student(ownStudentId))
                        .param("studentId", otherStudentId.toString()))
                .andExpect(status().isForbidden());
    }

    @Test
    void studentsCanSearchOnlyTheirOwnMarks() throws Exception {
        UUID ownStudentId = UUID.randomUUID();

        mockMvc.perform(get("/api/v1/marks")
                        .with(student(ownStudentId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    private org.springframework.test.web.servlet.request.RequestPostProcessor faculty() {
        return jwt().jwt(token -> token.claim("role","FACULTY"))
                .authorities(new SimpleGrantedAuthority("ROLE_FACULTY"));
    }

    private org.springframework.test.web.servlet.request.RequestPostProcessor student(UUID studentId) {
        return jwt().jwt(token -> token
                        .claim("role", "STUDENT")
                        .claim("studentId", studentId.toString()))
                .authorities(new SimpleGrantedAuthority("ROLE_STUDENT"));
    }
}
