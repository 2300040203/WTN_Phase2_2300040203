package com.collegelms.course.client;

import java.util.UUID;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "student-service", path = "/api/v1/students")
public interface StudentClient {
    @GetMapping("/{id}")
    StudentResponse getStudent(@PathVariable UUID id);

    record StudentResponse(UUID id, String studentName, String email) {}
}
