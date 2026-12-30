# Project Architecture

The system uses a Next.js frontend, Fastify PostgreSQL LMS API, Eureka discovery, Spring Cloud Gateway, and Student/Course/Marks Spring services with separate MySQL schemas. Kafka transports student-registration events to Marks. Resilience4J protects course enrollment calls to Student.

```mermaid
flowchart LR
  Browser --> Next[Next.js]
  Next --> Fastify[Fastify LMS API]
  Fastify --> PostgreSQL[(PostgreSQL)]
  Next --> Gateway[Spring Cloud Gateway]
  Gateway --> Eureka[Eureka]
  Eureka --> Student[Student Service]
  Eureka --> Course[Course Service]
  Eureka --> Marks[Marks Service]
  Student --> MySQL1[(studentdb)]
  Course --> MySQL2[(course_db)]
  Marks --> MySQL3[(marks_db)]
  Student --> Kafka[(Redpanda student-events)]
  Kafka --> Marks
  Course -->|OpenFeign| Student
```
