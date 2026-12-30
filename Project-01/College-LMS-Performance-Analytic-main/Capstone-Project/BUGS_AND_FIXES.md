# Bugs and Fixes

Audit update: 2026-12-26, after Phase A-D.

## Resolved and tested

### 1. Lesson completion returned HTTP 400 from the browser

Cause: the page issued a POST without a JSON body. The backend route accepted the request when `{}` was supplied.

Fix: [Course page](./apps/web/app/courses/%5BcourseId%5D/page.tsx) now sends `body: JSON.stringify({})`. API integration and browser tests confirmed the progress record persists in PostgreSQL and remains complete after a fresh progress read and page reload.

### 2. Student registration endpoint and page were missing

Fix: added `POST /api/v1/auth/register` and a `/register` page. The API validates name, email, password and schema-required Student profile fields; it normalizes email, enforces unique email/roll number and hashes the password with Argon2id.

Verification: valid registration returned 201 with a Student token, invalid input returned 400 and duplicate email returned 409. The browser form submitted successfully and navigated to the Student dashboard.

Follow-up: removed an invalid HTML `pattern` constraint that caused a browser-regex console error for roll numbers. Backend validation remains authoritative; the rebuilt registration page loads without the error, and the temporary browser QA account was removed after verification.

### 3. Student, Faculty, Course, Lesson, Assignment and Examination API CRUD was incomplete

Fix: added Create/Read/Update/Delete routes with role and owner checks, input validation, 404/403/409 responses and dependent-record deletion guards.

Verification: the automated live API suite exercised each lifecycle. It also confirmed the seeded Student and Course could not be deleted while academic data depended on them. Management CRUD pages for these resources are still not implemented.

## Remaining issues

### 4. AI assistant browser integration

The FastAPI endpoint returns deterministic fallback content, but the earlier browser test exposed a path/CORS mismatch between the Next.js assistant page and the FastAPI service. The AI service remains an optional scaffold and has not been corrected in this task.

### 5. Spring Course and Marks services

These are still application bootstraps without domain/API implementation.

### 6. Spring discovery/gateway integration

Eureka/Gateway/JWT dependencies and bootstrap classes exist, but Gateway routes, Feign clients, Kafka producers/consumers and Resilience4J fallback behavior remain unimplemented or unverified.

### 7. MinIO Compose image path

The previous `docker compose up` attempt returned pull access denied for `minio/minio:latest`. This storage issue is unchanged.

### 8. Eureka gateway DNS resolution

Cause: Eureka initially advertised the Windows host name, which the gateway DNS resolver could not resolve.

Fix: all Spring services use `eureka.instance.prefer-ip-address=true`; rebuilt services were registration-tested through the gateway.

### 9. Kafka live record probe

The Kafka topic, producer, event payload and consumer are implemented. The dedicated Redpanda cluster passed health checks, but a final registration event was not observed by the Redpanda consumer probe. This remains under Kafka runtime verification.

## Risk control

CRUD delete handlers return HTTP 409 while dependent academic or user records exist. No existing Student/Course data was removed during implementation. Automated test fixtures were removed after the integration run; the lesson completion record created for persistence verification remains as a valid LMS progress record.
