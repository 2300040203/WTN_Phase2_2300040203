package com.collegelms.marks.web;

import java.net.URI;
import java.util.Set;
import java.util.UUID;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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

import com.collegelms.marks.service.MarkService;
import com.collegelms.marks.web.MarkDtos.MarkPageResponse;
import com.collegelms.marks.web.MarkDtos.MarkRequest;
import com.collegelms.marks.web.MarkDtos.MarkResponse;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/v1/marks")
@Tag(name = "Marks", description = "Student assessment score management")
public class MarkController {
    private static final Set<String> SORT_FIELDS = Set.of("assessment", "score", "maxScore", "createdAt", "updatedAt");
    private final MarkService service;

    public MarkController(MarkService service) { this.service = service; }

    @GetMapping
    @Operation(summary = "Search marks", description = "Filters marks by student, course or assessment.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Marks returned"),
        @ApiResponse(responseCode = "400", description = "Invalid paging or sorting parameters"),
        @ApiResponse(responseCode = "401", description = "Authentication required")
    })
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY','STUDENT')")
    public MarkPageResponse search(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required=false) UUID studentId,
            @RequestParam(required=false) UUID courseId,
            @RequestParam(required=false) String assessment,
            @RequestParam(defaultValue="0") int page,
            @RequestParam(defaultValue="20") int size,
            @RequestParam(defaultValue="createdAt") String sortBy,
            @RequestParam(defaultValue="desc") String direction) {
        if (page < 0 || size < 1 || size > 100) throw new IllegalArgumentException("Invalid paging parameters.");
        if (!SORT_FIELDS.contains(sortBy)) throw new IllegalArgumentException("Unsupported sortBy field.");
        Sort.Direction sortDirection;
        try { sortDirection = Sort.Direction.fromString(direction); }
        catch (IllegalArgumentException exception) { throw new IllegalArgumentException("direction must be asc or desc."); }
        studentId = scopeStudentId(jwt, studentId);
        return MarkPageResponse.fromResponses(service.search(studentId, courseId, assessment,
                PageRequest.of(page, size, Sort.by(sortDirection, sortBy))));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get mark details")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY','STUDENT')")
    public MarkResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        MarkResponse mark = service.get(id);
        String role = jwt.getClaimAsString("role");
        if ("STUDENT".equalsIgnoreCase(role)) {
            String studentId = jwt.getClaimAsString("studentId");
            if (studentId == null || mark.studentId().toString().equals(studentId) == false) {
                throw new AccessDeniedException("Students may only access their own marks.");
            }
        }
        return mark;
    }

    @PostMapping
    @Operation(summary = "Create mark")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Mark created"),
        @ApiResponse(responseCode = "400", description = "Invalid score or assessment"),
        @ApiResponse(responseCode = "401", description = "Authentication required"),
        @ApiResponse(responseCode = "403", description = "Admin or faculty role required")
    })
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<MarkResponse> create(@Valid @RequestBody MarkRequest request) {
        MarkResponse mark = service.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(mark.id()).toUri();
        return ResponseEntity.created(location).body(mark);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update mark")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public MarkResponse update(@PathVariable UUID id, @Valid @RequestBody MarkRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete mark")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    private UUID scopeStudentId(Jwt jwt, UUID requestedStudentId) {
        String role = jwt.getClaimAsString("role");
        if (!"STUDENT".equalsIgnoreCase(role)) {
            return requestedStudentId;
        }
        String studentId = jwt.getClaimAsString("studentId");
        if (studentId == null) {
            throw new AccessDeniedException("Student identity is missing from the authentication token.");
        }
        UUID ownStudentId;
        try {
            ownStudentId = UUID.fromString(studentId);
        } catch (IllegalArgumentException exception) {
            throw new AccessDeniedException("Student identity in the authentication token is invalid.");
        }
        if (requestedStudentId != null && !requestedStudentId.equals(ownStudentId)) {
            throw new AccessDeniedException("Students may only access their own marks.");
        }
        return ownStudentId;
    }
}
