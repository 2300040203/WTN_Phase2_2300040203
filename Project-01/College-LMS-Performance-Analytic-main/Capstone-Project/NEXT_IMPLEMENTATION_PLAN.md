# Next Implementation Plan

Updated: 2026-12-26 after completing and testing the requested registration, progress and API CRUD work.

## Immediate next task

Build role-aware management screens for the tested CRUD APIs:

1. Admin Student and Faculty directory/forms.
2. Faculty/Admin Course and Lesson management.
3. Faculty/Admin Assignment and Examination management.
4. Confirm destructive actions and present server validation/conflict errors without hiding them.

Keep the current Next.js + Fastify + Prisma + PostgreSQL architecture. Do not route the UI through the incomplete Spring Gateway yet.

## Phase 1: Complete frontend CRUD and quality

- Add list/detail/create/edit flows for the six resource types.
- Include loading, empty, validation, unauthorized and dependency-conflict states.
- Add browser tests for registration, lesson progress and each management workflow.
- Run responsive and keyboard navigation checks at desktop/tablet/mobile sizes.

Acceptance:
- Existing seed and academic records are preserved.
- UI uses the current role-scoped API endpoints and exposes API errors clearly.
- Browser tests cover success, validation, permissions, persistence and conflict cases.

## Phase 2: Harden authentication and account lifecycle

- Add rate limiting, email verification, password reset and refresh-token lifecycle.
- Establish account provisioning/approval expectations for public Student registration.
- Add automated tests for token expiry, invalid credentials and account lifecycle.

Acceptance:
- No default or demo secret in production configuration.
- Token lifecycle and authorization tests pass.

## Phase 3: Complete Spring services incrementally

- Implement and test Course/Marks service domains before gateway routing.
- Configure isolated MySQL service databases without reusing external containers.
- Add and verify Eureka registrations, explicit Gateway routes, shared JWT authorization and Feign calls.
- Add Kafka registration event handling and Resilience4J behavior with deterministic tests.

Acceptance:
- Java/Maven build and tests run in a documented, reproducible environment.
- Gateway tests validate role boundaries and route failures.
- Kafka delivery and circuit-breaker fallback are observable.

## Phase 4: Broader LMS/analytics

- Fix the remaining AI assistant route/CORS mismatch; distinguish fallback from generated answers.
- Add notification workflows, audit logs, attendance reports/alerts and time-series analytics.
- Keep docs aligned with tested capabilities.
