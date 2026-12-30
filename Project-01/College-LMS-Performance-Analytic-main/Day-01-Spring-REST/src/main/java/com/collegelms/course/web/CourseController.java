package com.collegelms.course.web;

import java.net.URI;
import java.util.Set;
import java.util.UUID;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.collegelms.course.service.CourseService;
import com.collegelms.course.web.CourseDtos.CourseRequest;
import com.collegelms.course.web.CourseDtos.CoursePageResponse;
import com.collegelms.course.web.CourseDtos.CourseResponse;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/v1/courses")
@Tag(name = "Courses", description = "Course catalogue and student enrollment operations")
public class CourseController {
    private static final Set<String> SORT_FIELDS = Set.of("code", "name", "credits", "department", "createdAt", "updatedAt");
    private final CourseService service;

    public CourseController(CourseService service) { this.service = service; }

    @GetMapping
    @Operation(summary = "Search courses", description = "Returns a pageable course catalogue.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Courses returned"),
        @ApiResponse(responseCode = "400", description = "Invalid paging or sorting parameters"),
        @ApiResponse(responseCode = "401", description = "Authentication required")
    })
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY','STUDENT')")
    public CoursePageResponse search(
            @RequestParam(required=false) String search,
            @RequestParam(required=false) String department,
            @RequestParam(required=false) Boolean active,
            @RequestParam(defaultValue="0") int page,
            @RequestParam(defaultValue="20") int size,
            @RequestParam(defaultValue="name") String sortBy,
            @RequestParam(defaultValue="asc") String direction) {
        if (page < 0 || size < 1 || size > 100) throw new IllegalArgumentException("Invalid paging parameters.");
        if (!SORT_FIELDS.contains(sortBy)) throw new IllegalArgumentException("Unsupported sortBy field.");
        Sort.Direction sortDirection;
        try { sortDirection = Sort.Direction.fromString(direction); }
        catch (IllegalArgumentException exception) { throw new IllegalArgumentException("direction must be asc or desc."); }
        return CoursePageResponse.fromResponses(service.search(search, department, active,
                PageRequest.of(page, size, Sort.by(sortDirection, sortBy))));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get course details")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY','STUDENT')")
    public CourseResponse get(@PathVariable UUID id) { return service.get(id); }

    @PostMapping
    @Operation(summary = "Create course")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Course created"),
        @ApiResponse(responseCode = "400", description = "Invalid course request"),
        @ApiResponse(responseCode = "409", description = "Course code already exists")
    })
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<CourseResponse> create(@Valid @RequestBody CourseRequest request) {
        CourseResponse course = service.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(course.id()).toUri();
        return ResponseEntity.created(location).body(course);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update course")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public CourseResponse update(@PathVariable UUID id, @Valid @RequestBody CourseRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete course")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{courseId}/enrollments/{studentId}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public CourseResponse enroll(@PathVariable UUID courseId, @PathVariable UUID studentId) {
        return service.enroll(courseId, studentId);
    }

    @DeleteMapping("/{courseId}/enrollments/{studentId}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public CourseResponse unenroll(@PathVariable UUID courseId, @PathVariable UUID studentId) {
        return service.unenroll(courseId, studentId);
    }
}
