package com.collegelms.student.web;

import java.util.UUID;

import com.collegelms.student.model.Department;

public record DepartmentResponse(UUID id, String name) {
    public static DepartmentResponse from(Department department) {
        return new DepartmentResponse(department.getId(), department.getName());
    }
}
