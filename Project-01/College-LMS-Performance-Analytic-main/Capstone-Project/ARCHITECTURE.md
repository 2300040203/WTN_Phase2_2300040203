# Architecture

The system uses a Next.js frontend, an existing Fastify/Prisma LMS API, a PostgreSQL LMS database, and a Spring Cloud platform.

```text
Browser -> Next.js 15
Next.js -> Fastify/Prisma -> PostgreSQL (existing LMS)
Next.js -> Spring API Gateway :8080 -> Eureka :8761
Gateway -> Student :8081 -> MySQL studentdb
Gateway -> Course :8082 -> MySQL course_db
Gateway -> Marks :8083 -> MySQL marks_db
Student -> Kafka student-events -> Marks consumer
Course -> OpenFeign Student Service -> Spring Cloud LoadBalancer
```

PostgreSQL is preserved as the LMS system of record. Wipro Spring services use isolated MySQL databases and a separate named Docker volume.
