package com.collegelms.course.web;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

import com.collegelms.course.model.Course;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.Page;

public final class CourseDtos {
    private CourseDtos() {}

    public record CourseRequest(
            @NotBlank @Size(max = 30) String code,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 2000) String description,
            @Min(1) @Max(30) Integer credits,
            @Size(max = 150) String department,
            Boolean active) {}

    public record CourseResponse(
            UUID id, String code, String name, String description, Integer credits,
            String department, boolean active, Set<UUID> studentIds, Instant createdAt, Instant updatedAt) {
        public static CourseResponse from(Course course) {
            return new CourseResponse(course.getId(), course.getCode(), course.getName(), course.getDescription(),
                    course.getCredits(), course.getDepartment(), course.isActive(), course.getStudentIds(),
                    course.getCreatedAt(), course.getUpdatedAt());
        }
    }

    public record CoursePageResponse(
            java.util.List<CourseResponse> items, long totalElements, int totalPages, int page, int size) {
        public static CoursePageResponse from(Page<Course> page) {
            return new CoursePageResponse(page.getContent().stream().map(CourseResponse::from).toList(),
                    page.getTotalElements(), page.getTotalPages(), page.getNumber(), page.getSize());
        }
        public static CoursePageResponse fromResponses(Page<CourseResponse> page) {
            return new CoursePageResponse(page.getContent(), page.getTotalElements(),
                    page.getTotalPages(), page.getNumber(), page.getSize());
        }
    }
}
