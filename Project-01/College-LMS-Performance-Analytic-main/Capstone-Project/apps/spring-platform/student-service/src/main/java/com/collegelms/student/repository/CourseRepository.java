package com.collegelms.student.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.collegelms.student.model.Course;

public interface CourseRepository extends JpaRepository<Course, UUID> {
}
