package com.collegelms.student.web;

import java.math.BigDecimal;
import java.util.Set;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StudentRequest(
        @NotBlank @Size(max = 201) String studentName,
        @Size(max = 100) String firstName,
        @Size(max = 100) String lastName,
        @NotBlank @Email @Size(max = 254) String email,
        @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal marks,
        @Min(1) @Max(12) Integer semester,
        UUID departmentId,
        @Size(max = 120) String department,
        Set<UUID> courseIds,
        @Valid AddressRequest address) {

    public StudentRequest {
        String normalizedName = studentName == null ? "" : studentName.strip();
        if (normalizedName.isEmpty()) {
            normalizedName = ((firstName == null ? "" : firstName.strip()) + " "
                    + (lastName == null ? "" : lastName.strip())).strip();
        }
        studentName = normalizedName;
        if (firstName == null || firstName.isBlank()) {
            String[] nameParts = normalizedName.split("\\s+", 2);
            firstName = nameParts.length == 0 ? "" : nameParts[0];
        } else {
            firstName = firstName.strip();
        }
        if (lastName == null || lastName.isBlank()) {
            String[] nameParts = normalizedName.split("\\s+", 2);
            lastName = nameParts.length > 1 ? nameParts[1] : "";
        } else {
            lastName = lastName.strip();
        }
        department = department == null || department.isBlank() ? null : department.strip();
        courseIds = courseIds == null ? Set.of() : Set.copyOf(courseIds);
    }

}
