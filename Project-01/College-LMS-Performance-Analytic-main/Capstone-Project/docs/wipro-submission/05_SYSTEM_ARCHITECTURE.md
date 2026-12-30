# 5. System Architecture

```mermaid
flowchart LR
    Browser[Next.js Frontend] --> LMS[Fastify LMS API]
    LMS --> PG[(PostgreSQL LMS)]
    Browser --> GW[Spring Cloud API Gateway]
    GW --> Eureka[Eureka Server]
    Eureka --> Student[Student Service]
    Eureka --> Course[Course Service]
    Eureka --> Marks[Marks Service]
    Student --> MySQL[(MySQL Student DB)]
    Course --> MySQL2[(MySQL Course DB)]
    Marks --> MySQL3[(MySQL Marks DB)]
    Student --> Kafka[(Redpanda student-events)]
    Kafka --> Marks
    Course -->|OpenFeign| Student
```

