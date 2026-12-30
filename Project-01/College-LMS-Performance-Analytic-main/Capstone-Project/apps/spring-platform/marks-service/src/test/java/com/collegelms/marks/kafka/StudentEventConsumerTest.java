package com.collegelms.marks.kafka;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import java.time.Instant;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.collegelms.platform.events.StudentRegisteredEvent;
import com.collegelms.marks.model.StudentEventNotification;
import com.collegelms.marks.repository.StudentEventNotificationRepository;
import org.springframework.test.util.ReflectionTestUtils;

class StudentEventConsumerTest {
    @Test
    void recordsTheLatestStudentRegistrationEvent() {
        StudentEventConsumer consumer = new StudentEventConsumer();
        StudentRegisteredEvent event = new StudentRegisteredEvent(
                UUID.randomUUID(), "Kafka Student", "kafka@example.test", "Engineering", Instant.now());

        consumer.consume(event);

        assertSame(event, consumer.getLastEvent());
        assertEquals("Kafka Student", consumer.getLastEvent().studentName());
    }

    @Test
    void ignoresInvalidStudentRegistrationEvents() {
        StudentEventConsumer consumer = new StudentEventConsumer();

        consumer.consume(new StudentRegisteredEvent(null, null, null, null, Instant.now()));

        assertNull(consumer.getLastEvent());
    }

    @Test
    void persistsStudentRegistrationNotification() {
        StudentEventConsumer consumer = new StudentEventConsumer();
        StudentEventNotificationRepository repository = mock(StudentEventNotificationRepository.class);
        ReflectionTestUtils.setField(consumer, "notificationRepository", repository);
        StudentRegisteredEvent event = new StudentRegisteredEvent(
                UUID.randomUUID(), "Notification Student", "notification@example.test",
                "Engineering", Instant.now());

        consumer.consume(event);

        verify(repository).save(any(StudentEventNotification.class));
    }
}
