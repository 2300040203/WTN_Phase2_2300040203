package com.collegelms.marks.web;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;

import com.collegelms.marks.model.Mark;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class MarkDtos {
    private MarkDtos() {}

    public record MarkRequest(
            @NotNull UUID studentId,
            UUID courseId,
            @NotBlank @Size(max=200) String assessment,
            @NotNull @DecimalMin("0") BigDecimal score,
            @NotNull @DecimalMin("0.01") @DecimalMax("100") BigDecimal maxScore) {}

    public record MarkResponse(UUID id, UUID studentId, UUID courseId, String assessment,
                               BigDecimal score, BigDecimal maxScore, BigDecimal percentage,
                               Instant createdAt, Instant updatedAt) {
        public static MarkResponse from(Mark mark) {
            BigDecimal percentage = mark.getMaxScore().compareTo(BigDecimal.ZERO) == 0
                    ? BigDecimal.ZERO
                    : mark.getScore().divide(mark.getMaxScore(), 4, java.math.RoundingMode.HALF_UP)
                            .multiply(new BigDecimal("100"));
            return new MarkResponse(mark.getId(), mark.getStudentId(), mark.getCourseId(),
                    mark.getAssessment(), mark.getScore(), mark.getMaxScore(), percentage,
                    mark.getCreatedAt(), mark.getUpdatedAt());
        }
    }

    public record MarkPageResponse(List<MarkResponse> items, long totalElements, int totalPages, int page, int size) {
        public static MarkPageResponse from(Page<Mark> page) {
            return new MarkPageResponse(page.getContent().stream().map(MarkResponse::from).toList(),
                    page.getTotalElements(), page.getTotalPages(), page.getNumber(), page.getSize());
        }
        public static MarkPageResponse fromResponses(Page<MarkResponse> page) {
            return new MarkPageResponse(page.getContent(), page.getTotalElements(),
                    page.getTotalPages(), page.getNumber(), page.getSize());
        }
    }
}
