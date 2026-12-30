package com.collegelms.marks.kafka;

import java.util.Comparator;
import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.collegelms.marks.model.StudentEventNotification;
import com.collegelms.marks.repository.StudentEventNotificationRepository;

@RestController
@RequestMapping("/api/v1/notifications")
public class StudentEventNotificationController {
    private final StudentEventNotificationRepository repository;

    public StudentEventNotificationController(StudentEventNotificationRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/student-events")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY','STUDENT')")
    public List<StudentEventNotification> latest() {
        return repository.findAll().stream()
                .sorted(Comparator.comparing(StudentEventNotification::getCreatedAt).reversed())
                .limit(50)
                .toList();
    }
}
