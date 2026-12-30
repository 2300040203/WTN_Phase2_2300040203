# Test Report

Audit date: 2026-12-26

## Fresh results

| Suite | Result |
|---|---|
| Node static tests | PASS - 13/13 |
| Fastify live integration tests | PASS - 8/8 |
| Next.js TypeScript check | PASS |
| Spring Maven reactor | PASS - 10 tests (8 Student, 1 Course, 1 Marks) |
| Spring executable package | PASS |
| Next.js TypeScript check | PASS |
| Fastify API build | PASS |
| Next.js production build | PASS - 9 routes generated |
| Eureka live health | PASS |
| Student/Course/Marks live health | PASS |
| Gateway live health | PASS |
| Eureka registrations | PASS - gateway, student, course and marks registered |
| JWT gateway Student/Course/Marks CRUD | PASS; exact QA records removed |
| Dedicated Wipro MySQL | PASS - studentdb, course_db and marks_db verified |
| Redpanda Kafka cluster | PASS - cluster healthy |
| Kafka registration event live record | BLOCKED - topic/producer/consumer code present, but no broker record observed in the final runtime probe |
