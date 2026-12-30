package com.collegelms.platform.events;

import java.time.Instant;
import java.util.UUID;

public record StudentRegisteredEvent(
        UUID studentId,
        String studentName,
        String email,
        String department,
        Instant occurredAt) {}
