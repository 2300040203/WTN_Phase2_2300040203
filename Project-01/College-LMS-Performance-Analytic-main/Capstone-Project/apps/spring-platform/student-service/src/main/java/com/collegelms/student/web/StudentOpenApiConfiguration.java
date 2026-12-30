package com.collegelms.student.web;

import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;

@Configuration
@OpenAPIDefinition(info = @Info(
        title = "College LMS Student Service API",
        version = "v1",
        description = "Student records, academic details, department membership and course enrollment."))
public class StudentOpenApiConfiguration {
}
