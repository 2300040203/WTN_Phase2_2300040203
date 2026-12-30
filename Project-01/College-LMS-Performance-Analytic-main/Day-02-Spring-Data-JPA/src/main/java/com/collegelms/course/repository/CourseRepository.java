package com.collegelms.course.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.collegelms.course.model.Course;

public interface CourseRepository extends JpaRepository<Course, UUID> {
    boolean existsByCodeIgnoreCase(String code);
    boolean existsByCodeIgnoreCaseAndIdNot(String code, UUID id);
    Optional<Course> findByCodeIgnoreCase(String code);

    @Query("""
            SELECT c FROM Course c
            WHERE (:search IS NULL OR LOWER(c.code) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(c.name) LIKE LOWER(CONCAT('%', :search, '%')))
              AND (:department IS NULL OR LOWER(c.department) = LOWER(:department))
              AND (:active IS NULL OR c.active = :active)
            """)
    Page<Course> search(
            @Param("search") String search,
            @Param("department") String department,
            @Param("active") Boolean active,
            Pageable pageable);
}
