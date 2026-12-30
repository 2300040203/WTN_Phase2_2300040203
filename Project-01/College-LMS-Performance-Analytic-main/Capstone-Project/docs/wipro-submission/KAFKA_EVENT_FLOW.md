# Kafka Event Flow

```mermaid
sequenceDiagram
  participant Student as Student Service
  participant Kafka as Redpanda
  participant Marks as Marks Service
  Student->>Kafka: Publish StudentRegisteredEvent
  Kafka-->>Marks: Deliver student-events
  Marks->>Marks: Validate and persist notification
  Marks-->>Client: Expose latest event and notification API
```

Verified topic: `student-events`
Verified consumer group: `marks-service`
Verified lag: 0
