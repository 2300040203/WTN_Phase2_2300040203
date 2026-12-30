# Final Project Audit

| Requirement | Implementation | Verification | Actual result | Status |
|---|---|---|---|---|
| Next.js frontend | `apps/web` | Production build and live HTTP 200 | Build succeeded; `/` returned 200 | COMPLETE |
| Fastify API | `apps/api/src/server.ts` | TypeScript build, live health call | Build passed; `/api/v1/health` returned 200 | COMPLETE |
| PostgreSQL LMS database | Prisma schema and migration | Seed and live admin login/dashboard | Seed completed; dashboard returned live metrics | COMPLETE |
| JWT and Argon2 authentication | Fastify JWT, Prisma User, Argon2 | Login, role dashboard, 401 access test | ADMIN login succeeded; unauthorized returned 401 | COMPLETE |
| Spring Student Service | `apps/spring-platform/student-service` | Maven tests and live port 8081 | 8 tests passed; live health 200 | COMPLETE |
| Spring Course Service | `apps/spring-platform/course-service` | Maven tests and live port 8082 | Integration test passed; live health 200 | COMPLETE |
| Spring Marks Service | `apps/spring-platform/marks-service` | Maven tests and live port 8083 | Kafka unit tests passed; live health 200 | COMPLETE |
| Eureka | `discovery-server` | Live health and registered applications | Eureka 200; services registered | COMPLETE |
| API Gateway | `api-gateway` | Live port 8080 | Gateway health 200 | COMPLETE |
| Kafka topic | Redpanda compose | Broker health, topic, direct publish | Healthy; topic exists; offset payload consumed | COMPLETE |
| Kafka producer | StudentService KafkaTemplate | Live student POST and broker offset | Student POST succeeded and event reached offset 2 | COMPLETE |
| Kafka consumer | MarksService listener | Stable consumer group and latest-event endpoint | `marks-service` group Stable; latest event returned | COMPLETE |
| Invalid Kafka events | Consumer validation | Unit test | Invalid event ignored and latest event stayed null | COMPLETE |
| Resilience4J | CourseService enroll | Live circuit-breaker actuator | CLOSED, OPEN, and recovery to CLOSED verified; HALF_OPEN observed | COMPLETE |
| OpenFeign JWT propagation | Course application interceptor | Live authenticated enrollment | Enrollment saved after fix | COMPLETE |
| MySQL databases | Docker Compose and Flyway/JPA | Live JDBC health and migration startup | Student/course/marks databases started successfully | COMPLETE |
| Prisma validation | `apps/api/prisma/schema.prisma` | Generate/build/seed | Schema generated; seed and build succeeded | COMPLETE |
| Browser E2E | Existing Next UI | Integrated browser automation and live interactions | Admin/faculty/student login and dashboards, student create/edit/delete, faculty course create/roster, logout, and unauthorized-route rejection verified | COMPLETE |
| Browser marks workspace | Next UI and Spring marks API | Browser inspection and live Spring API CRUD | No dedicated Next.js marks workspace found; Spring marks CRUD verified separately | PARTIAL |

