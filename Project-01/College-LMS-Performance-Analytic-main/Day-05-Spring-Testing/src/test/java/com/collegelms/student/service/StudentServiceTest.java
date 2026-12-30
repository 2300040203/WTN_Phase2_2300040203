package com.collegelms.student.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.collegelms.student.model.Department;
import com.collegelms.student.repository.CourseRepository;
import com.collegelms.student.repository.DepartmentRepository;
import com.collegelms.student.repository.StudentRepository;
import com.collegelms.student.web.StudentRequest;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import java.util.concurrent.CompletableFuture;
import com.collegelms.platform.events.StudentRegisteredEvent;
import org.springframework.kafka.support.SendResult;
import java.util.concurrent.CompletableFuture;

@ExtendWith(MockitoExtension.class)
class StudentServiceTest {
    @Mock
    private StudentRepository studentRepository;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private CourseRepository courseRepository;

    @Mock
    private KafkaTemplate<String, StudentRegisteredEvent> kafkaTemplate;

    @InjectMocks
    private StudentService studentService;

    @Test
    void rejectsDuplicateEmailBeforeCreatingStudent() {
        when(studentRepository.existsByEmailIgnoreCase("student@example.test")).thenReturn(true);

        assertThrows(DuplicateStudentException.class, () -> studentService.create(request("student@example.test")));
    }

    @Test
    void rejectsMarksOutsideTheSupportedRange() {
        StudentRequest request = new StudentRequest(
                "Valid Student", null, null, "student@example.test", new BigDecimal("100.01"),
                1, null, null, Set.of(), null);

        assertThrows(InvalidMarksException.class, () -> studentService.create(request));
    }

    @Test
    void createsDepartmentByNameWhenNoDepartmentIdIsProvided() {
        Department department = new Department("Engineering");
        when(studentRepository.existsByEmailIgnoreCase("student@example.test")).thenReturn(false);
        when(departmentRepository.findByNameIgnoreCase("Engineering")).thenReturn(Optional.empty());
        when(departmentRepository.save(org.mockito.ArgumentMatchers.any(Department.class))).thenReturn(department);
        when(studentRepository.save(org.mockito.ArgumentMatchers.any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(kafkaTemplate.send(eq("student-events"), anyString(), any(StudentRegisteredEvent.class)))
                .thenReturn(CompletableFuture.completedFuture(null));

        studentService.create(request("student@example.test"));

        verify(departmentRepository).save(org.mockito.ArgumentMatchers.any(Department.class));
        verify(studentRepository).save(org.mockito.ArgumentMatchers.any());
        verify(kafkaTemplate).send(eq("student-events"), anyString(), any(StudentRegisteredEvent.class));
    }

    private StudentRequest request(String email) {
        return new StudentRequest(
                "Valid Student", null, null, email, new BigDecimal("75"), 1,
                null, "Engineering", Set.of(), null);
    }
}
