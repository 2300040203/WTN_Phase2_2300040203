# 11. Kafka Implementation

The `student-events` topic is created in student-service. Student creation publishes `StudentRegisteredEvent` through `KafkaTemplate`; marks-service explicitly consumes the topic as `marks-service`.

Live verification confirmed a Stable consumer group and latest event:
- Topic: `student-events`
- Consumer group: `marks-service`
- Verified event payload: studentId, studentName, email, department, occurredAt
- Invalid payloads are ignored and processing failures are logged

