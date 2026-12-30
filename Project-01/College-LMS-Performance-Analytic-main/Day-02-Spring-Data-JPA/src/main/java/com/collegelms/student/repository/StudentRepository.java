package com.collegelms.student.repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.collegelms.student.model.Student;
import com.collegelms.student.model.Department;

public interface StudentRepository extends JpaRepository<Student, UUID> {
    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, UUID id);

    List<Student> findByDepartment(Department department);

    List<Student> findByMarksGreaterThan(BigDecimal marks);

    @Query("""
            SELECT s FROM Student s
            WHERE LOWER(CONCAT(s.firstName, ' ', s.lastName)) LIKE LOWER(CONCAT('%', :studentName, '%'))
            """)
    List<Student> findByStudentName(@Param("studentName") String studentName);

    @Query("""
            SELECT s FROM Student s
            WHERE (:departmentId IS NULL OR s.department.id = :departmentId)
              AND (:minimumMarks IS NULL OR s.marks >= :minimumMarks)
              AND (:studentName IS NULL OR
                   LOWER(CONCAT(s.firstName, ' ', s.lastName)) LIKE LOWER(CONCAT('%', :studentName, '%'))
                   OR LOWER(s.email) LIKE LOWER(CONCAT('%', :studentName, '%')))
            """)
    Page<Student> search(
            @Param("departmentId") UUID departmentId,
            @Param("minimumMarks") BigDecimal minimumMarks,
            @Param("studentName") String studentName,
            Pageable pageable);
}
