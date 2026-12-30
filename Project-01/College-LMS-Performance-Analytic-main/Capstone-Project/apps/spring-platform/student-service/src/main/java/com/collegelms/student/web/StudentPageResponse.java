package com.collegelms.student.web;

import java.util.List;

import org.springframework.data.domain.Page;

public record StudentPageResponse(
        List<StudentResponse> items,
        int page,
        int size,
        long totalElements,
        int totalPages) {

    public static StudentPageResponse from(Page<StudentResponse> result) {
        return new StudentPageResponse(
                result.getContent(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages());
    }
}
