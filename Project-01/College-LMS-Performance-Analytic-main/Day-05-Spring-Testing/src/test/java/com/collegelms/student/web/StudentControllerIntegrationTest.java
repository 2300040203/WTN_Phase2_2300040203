package com.collegelms.student.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.junit.jupiter.api.Assertions.assertEquals;
import org.junit.jupiter.api.BeforeEach;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import com.jayway.jsonpath.JsonPath;
import com.collegelms.student.model.Course;
import com.collegelms.student.model.Department;
import com.collegelms.student.repository.CourseRepository;
import com.collegelms.student.repository.DepartmentRepository;
import com.collegelms.student.repository.StudentRepository;
import com.collegelms.platform.events.StudentRegisteredEvent;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.kafka.support.SendResult;
import java.util.concurrent.CompletableFuture;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:student-test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false",
        "eureka.client.enabled=false",
        "spring.cloud.discovery.enabled=false",
        "spring.kafka.listener.auto-startup=false",
        "security.jwt.secret=student-service-test-secret-with-at-least-32-bytes"
})
@AutoConfigureMockMvc
class StudentControllerIntegrationTest {
    private static final String STUDENTS = "/api/v1/students";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private StudentRepository studentRepository;

    @MockitoBean
    private KafkaTemplate<String, StudentRegisteredEvent> kafkaTemplate;

    @BeforeEach
    void configureKafka() {
        when(kafkaTemplate.send(anyString(), anyString(), any(StudentRegisteredEvent.class)))
                .thenReturn(CompletableFuture.completedFuture(null));
    }

    @Test
    void createsSearchesUpdatesAndDeletesStudent() throws Exception {
        Department department = departmentRepository.save(new Department("Computer Science"));
        Course course = courseRepository.save(new Course("CS101", "Introduction to Computing", null, 3));
        String body = """
                {
                  "studentName": "Alex Morgan",
                  "firstName": "Alex",
                  "lastName": "Morgan",
                  "email": "alex.morgan@example.test",
                  "marks": 82.50,
                  "semester": 4,
                  "departmentId": "%s",
                  "courseIds": ["%s"],
                  "address": {
                    "line1": "1 College Road",
                    "city": "Springfield",
                    "country": "US"
                  }
                }
                """.formatted(department.getId(), course.getId());

        MvcResult created = mockMvc.perform(post(STUDENTS)
                        .with(admin())
                        .contentType("application/json")
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.studentName").value("Alex Morgan"))
                .andExpect(jsonPath("$.department").value("Computer Science"))
                .andExpect(jsonPath("$.departmentName").value("Computer Science"))
                .andExpect(jsonPath("$.courseIds[0]").value(course.getId().toString()))
                .andExpect(jsonPath("$.address.city").value("Springfield"))
                .andReturn();
        String id = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        assertEquals(1, studentRepository.findByDepartment(department).size());
        assertEquals(1, studentRepository.findByStudentName("alex").size());
        assertEquals(1, studentRepository.findByMarksGreaterThan(new BigDecimal("80")).size());

        mockMvc.perform(get(STUDENTS)
                        .with(admin())
                        .param("name", "alex")
                        .param("departmentId", department.getId().toString())
                        .param("minMarks", "80")
                        .param("page", "0")
                        .param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].id").value(id));

        mockMvc.perform(put(STUDENTS + "/" + id)
                        .with(admin())
                        .contentType("application/json")
                        .content("""
                                {
                                  "firstName": "Alex",
                                  "lastName": "Morgan",
                                  "email": "alex.morgan@example.test",
                                  "marks": 91,
                                  "semester": 5,
                                  "courseIds": ["%s"]
                                }
                                """.formatted(course.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.marks").value(91))
                .andExpect(jsonPath("$.semester").value(5))
                                .andExpect(jsonPath("$.courseIds[0]").value(course.getId().toString()))
                .andExpect(jsonPath("$.address").doesNotExist());

        mockMvc.perform(get(STUDENTS + "/" + id).with(admin()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.courseIds[0]").value(course.getId().toString()));

        mockMvc.perform(delete(STUDENTS + "/" + id).with(admin()))
                .andExpect(status().isNoContent());
        mockMvc.perform(get(STUDENTS + "/" + id).with(admin()))
                .andExpect(status().isNotFound());
    }

    @Test
    void createsDepartmentAndRejectsInvalidDepartmentInput() throws Exception {
        mockMvc.perform(post("/api/v1/departments")
                        .with(admin())
                        .contentType("application/json")
                        .content("""
                                {"name":"Engineering"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Engineering"));

        mockMvc.perform(post("/api/v1/departments")
                        .with(admin())
                        .contentType("application/json")
                        .content("""
                                {"name":" "}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rejectsInvalidFieldsAndDuplicateEmail() throws Exception {
        String invalid = """
                {
                  "firstName": "",
                  "lastName": "Morgan",
                  "email": "not-an-email",
                  "marks": 120,
                  "semester": 0
                }
                """;
        mockMvc.perform(post(STUDENTS).with(admin()).contentType("application/json").content(invalid))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.marks").exists());

        String valid = """
                {
                  "firstName": "Alex",
                  "lastName": "Morgan",
                  "email": "duplicate.case@example.test"
                }
                """;
        mockMvc.perform(post(STUDENTS).with(admin()).contentType("application/json").content(valid))
                .andExpect(status().isCreated());
        mockMvc.perform(post(STUDENTS).with(admin()).contentType("application/json").content(valid))
                .andExpect(status().isConflict());
    }

    @Test
    void studentEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get(STUDENTS)).andExpect(status().isUnauthorized());
    }

    @Test
    void facultyCanReadButCannotManageStudents() throws Exception {
        mockMvc.perform(get(STUDENTS).with(faculty())).andExpect(status().isOk());

        mockMvc.perform(post(STUDENTS)
                        .with(faculty())
                        .contentType("application/json")
                        .content("""
                                {
                                  "firstName": "Alex",
                                  "lastName": "Morgan",
                                  "email": "alex.morgan@example.test"
                                }
                                """))
                .andExpect(status().isForbidden());
    }

    private RequestPostProcessor admin() {
        return jwt()
                .jwt(token -> token.claim("role", "ADMIN"))
                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"));
    }

    private RequestPostProcessor faculty() {
        return jwt()
                .jwt(token -> token.claim("role", "FACULTY"))
                .authorities(new SimpleGrantedAuthority("ROLE_FACULTY"));
    }
}
