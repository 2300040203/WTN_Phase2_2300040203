package com.collegelms.student.web;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.collegelms.student.model.Department;
import com.collegelms.student.repository.DepartmentRepository;

import jakarta.validation.Valid;

@Validated
@RestController
@RequestMapping("/api/v1/departments")
@Tag(name = "Departments", description = "Department lookup and administration")
public class DepartmentController {
    private final DepartmentRepository departmentRepository;

    public DepartmentController(DepartmentRepository departmentRepository) {
        this.departmentRepository = departmentRepository;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    @Operation(summary = "List departments")
    public List<DepartmentResponse> list() {
        return departmentRepository.findAll().stream().map(DepartmentResponse::from).toList();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create or retrieve a department by name")
    public DepartmentResponse create(@Valid @RequestBody DepartmentRequest request) {
        return departmentRepository.findByNameIgnoreCase(request.name().strip())
                .map(DepartmentResponse::from)
                .orElseGet(() -> DepartmentResponse.from(
                        departmentRepository.save(new Department(request.name().strip()))));
    }
}
