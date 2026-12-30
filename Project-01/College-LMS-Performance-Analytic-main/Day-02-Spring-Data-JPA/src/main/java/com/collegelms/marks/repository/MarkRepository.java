package com.collegelms.marks.repository;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.collegelms.marks.model.Mark;

public interface MarkRepository extends JpaRepository<Mark, UUID> {
    @Query("""
            SELECT m FROM Mark m
            WHERE (:studentId IS NULL OR m.studentId = :studentId)
              AND (:courseId IS NULL OR m.courseId = :courseId)
              AND (:assessment IS NULL OR LOWER(m.assessment) LIKE LOWER(CONCAT('%', :assessment, '%')))
            """)
    Page<Mark> search(
            @Param("studentId") UUID studentId,
            @Param("courseId") UUID courseId,
            @Param("assessment") String assessment,
            Pageable pageable);
}
