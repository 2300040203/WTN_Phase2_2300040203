package com.collegelms.course.service;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.collegelms.course.model.Course;
import com.collegelms.course.repository.CourseRepository;
import com.collegelms.course.web.CourseDtos.CourseRequest;
import com.collegelms.course.web.CourseDtos.CourseResponse;
import com.collegelms.course.client.StudentClient;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;

@Service
@Transactional(readOnly = true)
public class CourseService {
    private final CourseRepository repository;
    private final StudentClient studentClient;

    public CourseService(CourseRepository repository, StudentClient studentClient) {
        this.repository = repository;
        this.studentClient = studentClient;
    }

    public Page<CourseResponse> search(String search, String department, Boolean active, Pageable pageable) {
        String normalizedSearch = blankToNull(search);
        String normalizedDepartment = blankToNull(department);
        return repository.search(normalizedSearch, normalizedDepartment, active, pageable).map(CourseResponse::from);
    }

    public CourseResponse get(UUID id) { return CourseResponse.from(find(id)); }

    @Transactional
    public CourseResponse create(CourseRequest request) {
        if (repository.existsByCodeIgnoreCase(request.code().strip())) {
            throw new CourseExceptions.DuplicateCourseException("A course with this code already exists.");
        }
        Course course = new Course(request.code().strip(), request.name().strip(), request.description(),
                request.credits(), blankToNull(request.department()));
        if (request.active() != null && !request.active()) {
            course.update(course.getCode(), course.getName(), course.getDescription(), course.getCredits(),
                    course.getDepartment(), false);
        }
        return CourseResponse.from(repository.save(course));
    }

    @Transactional
    public CourseResponse update(UUID id, CourseRequest request) {
        Course course = find(id);
        if (repository.existsByCodeIgnoreCaseAndIdNot(request.code().strip(), id)) {
            throw new CourseExceptions.DuplicateCourseException("A course with this code already exists.");
        }
        course.update(request.code().strip(), request.name().strip(), request.description(), request.credits(),
                blankToNull(request.department()), request.active() == null || request.active());
        return CourseResponse.from(repository.save(course));
    }

    @Transactional
    public void delete(UUID id) { repository.delete(find(id)); }

    @Transactional
    @CircuitBreaker(name = "studentService", fallbackMethod = "enrollFallback")
    public CourseResponse enroll(UUID courseId, UUID studentId) {
        studentClient.getStudent(studentId);
        Course course = find(courseId);
        course.enroll(studentId);
        return CourseResponse.from(repository.save(course));
    }

    CourseResponse enrollFallback(UUID courseId, UUID studentId, Throwable failure) {
        throw new IllegalStateException("Student Service is unavailable; enrollment was not changed.", failure);
    }

    @Transactional
    public CourseResponse unenroll(UUID courseId, UUID studentId) {
        Course course = find(courseId);
        course.unenroll(studentId);
        return CourseResponse.from(repository.save(course));
    }

    private Course find(UUID id) {
        return repository.findById(id).orElseThrow(
                () -> new CourseExceptions.CourseNotFoundException("Course not found."));
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
