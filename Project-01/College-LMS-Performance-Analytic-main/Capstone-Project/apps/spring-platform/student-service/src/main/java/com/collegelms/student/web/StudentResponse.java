package com.collegelms.student.web;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.collegelms.student.model.Course;
import com.collegelms.student.model.Student;

public record StudentResponse(
        UUID studentId,
        String studentName,
        String department,
        List<UUID> courseIds,
        UUID id,
        String firstName,
        String lastName,
        String email,
        BigDecimal marks,
        Integer semester,
        UUID departmentId,
        String departmentName,
        AddressResponse address,
        Instant createdAt,
        Instant updatedAt) {

    public static StudentResponse from(Student student) {
        var department = student.getDepartment();
        var address = student.getAddress();
        AddressResponse addressResponse = address == null ? null : new AddressResponse(
                address.getLine1(),
                address.getLine2(),
                address.getCity(),
                address.getRegion(),
                address.getPostalCode(),
                address.getCountry());
        return new StudentResponse(
                student.getId(),
                student.getStudentName(),
                department == null ? null : department.getName(),
                student.getCourses().stream().map(Course::getId).sorted().toList(),
                student.getId(),
                student.getFirstName(),
                student.getLastName(),
                student.getEmail(),
                student.getMarks(),
                student.getSemester(),
                department == null ? null : department.getId(),
                department == null ? null : department.getName(),
                addressResponse,
                student.getCreatedAt(),
                student.getUpdatedAt());
    }

    public record AddressResponse(
            String line1,
            String line2,
            String city,
            String region,
            String postalCode,
            String country) {
    }
}
