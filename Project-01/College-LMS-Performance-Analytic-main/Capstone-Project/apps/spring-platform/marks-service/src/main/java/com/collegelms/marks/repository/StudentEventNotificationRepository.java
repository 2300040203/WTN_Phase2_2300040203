package com.collegelms.marks.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.collegelms.marks.model.StudentEventNotification;

public interface StudentEventNotificationRepository
        extends JpaRepository<StudentEventNotification, UUID> {
}
