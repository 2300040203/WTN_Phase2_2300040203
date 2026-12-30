package com.collegelms.marks.kafka;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.collegelms.platform.events.StudentRegisteredEvent;
import com.collegelms.marks.model.StudentEventNotification;
import com.collegelms.marks.repository.StudentEventNotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import java.util.concurrent.atomic.AtomicReference;

@Component
public class StudentEventConsumer {
    private static final Logger LOGGER = LoggerFactory.getLogger(StudentEventConsumer.class);

    private final AtomicReference<StudentRegisteredEvent> lastEvent = new AtomicReference<>();

    private StudentEventNotificationRepository notificationRepository;

    public StudentEventConsumer() {
    }

    @Autowired
    public StudentEventConsumer(StudentEventNotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @KafkaListener(topics = "student-events", groupId = "marks-service")
    public void consume(StudentRegisteredEvent event) {
        if (event == null || event.studentId() == null || event.studentName() == null) {
            LOGGER.warn("Ignored invalid student event payload");
            return;
        }
        try {
            lastEvent.set(event);
            if (notificationRepository != null) {
                notificationRepository.save(new StudentEventNotification(
                        event.studentId(), event.studentName(), event.email(),
                        event.department(), event.occurredAt()));
            }
            LOGGER.info("Received student registration event: studentId={} name={} department={}",
                    event.studentId(), event.studentName(), event.department());
        } catch (RuntimeException exception) {
            LOGGER.error("Failed to process student registration event", exception);
        }
    }

    public StudentRegisteredEvent getLastEvent() { return lastEvent.get(); }
}
