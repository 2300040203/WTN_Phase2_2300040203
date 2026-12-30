package com.collegelms.marks.kafka;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class StudentEventStatusController {
    private final StudentEventConsumer consumer;

    public StudentEventStatusController(StudentEventConsumer consumer) { this.consumer = consumer; }

    @GetMapping("/api/v1/events/student-events/latest")
    public StudentEventStatus latest() {
        var event = consumer.getLastEvent();
        return event == null
                ? new StudentEventStatus(false, null)
                : new StudentEventStatus(true, event);
    }

    public record StudentEventStatus(boolean received, Object event) {}
}
