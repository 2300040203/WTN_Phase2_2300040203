package com.collegelms.student.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.collegelms.student.model.Department;

public interface DepartmentRepository extends JpaRepository<Department, UUID> {
    java.util.Optional<Department> findByNameIgnoreCase(String name);
}
