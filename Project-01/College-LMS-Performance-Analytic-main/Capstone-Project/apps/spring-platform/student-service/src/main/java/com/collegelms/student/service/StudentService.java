package com.collegelms.student.service;

import java.math.BigDecimal;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.kafka.core.KafkaTemplate;

import com.collegelms.student.model.Address;
import com.collegelms.student.model.Course;
import com.collegelms.student.model.Department;
import com.collegelms.student.model.Student;
import com.collegelms.student.repository.CourseRepository;
import com.collegelms.student.repository.DepartmentRepository;
import com.collegelms.student.repository.StudentRepository;
import com.collegelms.student.web.AddressRequest;
import com.collegelms.student.web.StudentRequest;
import com.collegelms.student.web.StudentResponse;
import com.collegelms.platform.events.StudentRegisteredEvent;
import java.time.Instant;
import java.util.concurrent.ExecutionException;

@Service
@Transactional(readOnly = true)
public class StudentService {
    private final StudentRepository studentRepository;
    private final DepartmentRepository departmentRepository;
    private final CourseRepository courseRepository;
    private final KafkaTemplate<String, StudentRegisteredEvent> kafkaTemplate;

    public StudentService(
            StudentRepository studentRepository,
            DepartmentRepository departmentRepository,
            CourseRepository courseRepository,
            KafkaTemplate<String, StudentRegisteredEvent> kafkaTemplate) {
        this.studentRepository = studentRepository;
        this.departmentRepository = departmentRepository;
        this.courseRepository = courseRepository;
        this.kafkaTemplate = kafkaTemplate;
    }

    public Page<StudentResponse> search(
            UUID departmentId,
            BigDecimal minimumMarks,
            String name,
            Pageable pageable) {
        if (minimumMarks != null
                && (minimumMarks.compareTo(BigDecimal.ZERO) < 0
                        || minimumMarks.compareTo(new BigDecimal("100")) > 0)) {
            throw new IllegalArgumentException("minMarks must be between 0 and 100.");
        }
        if (minimumMarks != null && minimumMarks.compareTo(BigDecimal.ZERO) == 0) {
            minimumMarks = null;
        }
        String normalizedName = name == null || name.isBlank() ? null : name.strip();
        return studentRepository.search(departmentId, minimumMarks, normalizedName, pageable)
                .map(StudentResponse::from);
    }

    public StudentResponse get(UUID id) {
        return StudentResponse.from(findStudent(id));
    }

    @Transactional
    public StudentResponse create(StudentRequest request) {
        validateMarks(request.marks());
        if (studentRepository.existsByEmailIgnoreCase(request.email().strip())) {
            throw new DuplicateStudentException("A student with this email already exists.");
        }
        Student student = new Student();
        apply(student, request);
        Student saved = studentRepository.save(student);
        try {
            UUID eventStudentId = saved.getId();
            String eventKey = eventStudentId == null ? saved.getEmail() : eventStudentId.toString();
            kafkaTemplate.send("student-events", eventKey, new StudentRegisteredEvent(
                    eventStudentId,
                    saved.getStudentName(),
                    saved.getEmail(),
                    saved.getDepartment() == null ? null : saved.getDepartment().getName(),
                    Instant.now())).get();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while publishing student registration event.", exception);
        } catch (ExecutionException exception) {
            throw new IllegalStateException("Failed to publish student registration event.", exception);
        }
        return StudentResponse.from(saved);
    }

    @Transactional
    public StudentResponse update(UUID id, StudentRequest request) {
        validateMarks(request.marks());
        Student student = findStudent(id);
        if (studentRepository.existsByEmailIgnoreCaseAndIdNot(request.email().strip(), id)) {
            throw new DuplicateStudentException("A student with this email already exists.");
        }
        apply(student, request);
        return StudentResponse.from(studentRepository.save(student));
    }

    @Transactional
    public void delete(UUID id) {
        studentRepository.delete(findStudent(id));
    }

    private Student findStudent(UUID id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> new StudentNotFoundException("Student not found."));
    }

    private void apply(Student student, StudentRequest request) {
        Department department = resolveDepartment(student, request);
        Set<Course> courses = resolveCourses(request.courseIds());
        student.update(
                request.firstName().strip(),
                request.lastName().strip(),
                request.email().strip(),
                request.marks(),
                request.semester(),
                department,
                toAddress(request.address()),
                courses);
    }

    private Department resolveDepartment(Student student, StudentRequest request) {
        if (request.departmentId() != null) {
            Department department = departmentRepository.findById(request.departmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department not found."));
            if (request.department() != null && !department.getName().equalsIgnoreCase(request.department())) {
                throw new IllegalArgumentException("department and departmentId must refer to the same department.");
            }
            return department;
        }
        if (request.department() == null) {
            return student.getDepartment();
        }
        return departmentRepository.findByNameIgnoreCase(request.department())
                .orElseGet(() -> departmentRepository.save(new Department(request.department())));
    }

    private Set<Course> resolveCourses(Set<UUID> courseIds) {
        if (courseIds.isEmpty()) {
            return Set.of();
        }
        var courses = courseRepository.findAllById(courseIds);
        if (courses.size() != courseIds.size()) {
            throw new ResourceNotFoundException("One or more courses were not found.");
        }
        return new LinkedHashSet<>(courses);
    }

    private void validateMarks(BigDecimal marks) {
        if (marks != null && (marks.compareTo(BigDecimal.ZERO) < 0
                || marks.compareTo(new BigDecimal("100")) > 0)) {
            throw new InvalidMarksException("marks must be between 0 and 100.");
        }
    }

    private Address toAddress(AddressRequest request) {
        return request == null
                ? null
                : new Address(
                        request.line1().strip(),
                        blankToNull(request.line2()),
                        request.city().strip(),
                        blankToNull(request.region()),
                        blankToNull(request.postalCode()),
                        request.country().strip());
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
