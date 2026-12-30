# Wipro TalentNext and LMS Requirements Tracker

Verified: 2026-12-26 (management UI phase)

This tracker distinguishes verified behavior from schema-only or page-only evidence. A feature is not marked complete merely because a model, route, or screen exists.

Required status meanings:

- **IMPLEMENTED AND TESTED**
- **IMPLEMENTED BUT NOT TESTED**
- **PARTIALLY IMPLEMENTED**
- **NOT IMPLEMENTED**

For legacy matrix rows, `Done`, `Partial` and `Missing` mean **IMPLEMENTED AND TESTED**, **PARTIALLY IMPLEMENTED** and **NOT IMPLEMENTED**, respectively.

## 2026-12-26 live audit

| Area | Status |
|---|---|
| Registration endpoint and registration page | IMPLEMENTED AND TESTED |
| Lesson completion API/UI and PostgreSQL persistence | IMPLEMENTED AND TESTED |
| Student CRUD API | IMPLEMENTED AND TESTED |
| Faculty CRUD API | IMPLEMENTED AND TESTED |
| Course and Lesson CRUD APIs | IMPLEMENTED AND TESTED |
| Assignment and Examination CRUD APIs | IMPLEMENTED AND TESTED |
| Student, Faculty, Course, Lesson, Assignment and Examination management UI | IMPLEMENTED AND TESTED - six role-aware database-backed workspaces; representative browser mutation workflows verified |
| Next.js production build and type check | IMPLEMENTED AND TESTED |
| Fastify TypeScript build | IMPLEMENTED AND TESTED |
| Prisma schema and migration status | IMPLEMENTED AND TESTED |
| Static tests | IMPLEMENTED AND TESTED - 13/13 passed |
| Live API integration tests | IMPLEMENTED AND TESTED - 8/8 passed |
| Responsive management layout | PARTIALLY IMPLEMENTED - widths 390px, 768px and 1280px passed no-overflow smoke checks; keyboard/accessibility matrix not tested |
| Comprehensive automated management browser E2E matrix | NOT IMPLEMENTED |
| Spring Student Service | PARTIALLY IMPLEMENTED |
| Spring Discovery/Course/Marks/Gateway | PARTIALLY IMPLEMENTED |
| Eureka routing, Feign calls, Kafka flow and Resilience4J behavior | NOT IMPLEMENTED |

## 2026-12-26 implementation update

| Area | Evidence | Status |
|---|---|---|
| Spring Student/Course/Marks code | CRUD, relationships, validation, paging/search, Spring Security and OpenAPI implemented | IMPLEMENTED AND TESTED |
| Spring Maven build | 10 tests passed; executable package passed | IMPLEMENTED AND TESTED |
| Wipro MySQL | Three isolated databases verified on port 3308 | IMPLEMENTED AND TESTED |
| Eureka and Gateway | Four applications registered; gateway health and JWT CRUD route flow passed | IMPLEMENTED AND TESTED |
| OpenFeign and LoadBalancer | Student lookup client and circuit-breaker fallback implemented | IMPLEMENTED AND TESTED in source/build; live outage state partial |
| Kafka | Topic, producer, event payload and consumer implemented | PARTIALLY IMPLEMENTED |
| Frontend gateway client | Typed bearer gateway helper and environment setting added | IMPLEMENTED BUT NOT TESTED |
| Submission artifacts | Architecture/database/API/setup/test/demo/presentation/checklist docs and Postman collection added | IMPLEMENTED AND TESTED by file/build review |

## Phase 0 audit checklist

- Repository structure: AUDITED
- Spring module inventory: AUDITED
- Java/Maven baseline: Java 25 host; Maven containerized on Java 21
- Docker: Docker Desktop available; LMS PostgreSQL and external MySQL containers observed
- PostgreSQL/Prisma: existing data and volumes preserved
- Dedicated Wipro MySQL: repository-defined isolated Compose profile on port 3308
- Fastify routes/auth: existing JWT/role implementation identified
- Existing tests: static, integration, frontend TypeScript and Spring Maven suites identified
- Existing Wipro docs: read and reconciled

## Requirements matrix (current implementation status)

| Requirement | Current implementation | Missing implementation / gap | Files involved | Priority | Test method | Completion status |
|---|---|---|---|---|---|---|
| Preserve and verify the existing LMS login | Fastify issues 20-minute JWT access tokens; Argon2 password verification, role checks, `/users/me`, API and browser login were verified. | Registration, password reset, refresh-token rotation, revocation, lockout/rate limiting and production-grade token storage. Browser currently stores its token in `sessionStorage`. | [API server](./apps/api/src/server.ts), [login page](./apps/web/app/page.tsx), [seed](./apps/api/prisma/seed.ts) | P0 | Login API, valid/invalid credential, role authorization, token expiry and browser tests. | Partial |
| Keep the current PostgreSQL LMS data and features | PostgreSQL/Prisma schema, migration and seed exist; core dashboard, courses, lessons, assignments, exams and attendance APIs are implemented. | Protect all current behavior while introducing Spring services; define explicit ownership and synchronization for data crossing service boundaries. | [Prisma schema](./apps/api/prisma/schema.prisma), [API server](./apps/api/src/server.ts), [Compose](./docker-compose.yml) | P0 | Regression API/browser tests against a preserved database volume. | Partial |
| Host prerequisites for Java 21 and Maven | Host Java 25 and Docker; containerized Maven/Temurin 21 build and test route verified. | Java 21 and Maven are not installed on the host; keep using the pinned container route rather than changing the host JDK. | [Spring workspace](./apps/spring-platform/README.md), [Spring parent POM](./apps/spring-platform/pom.xml) | P0 | Containerized Maven test/build with Java 21. | Done |
| Student Service with Spring Boot, JPA and MySQL | Spring Student CRUD API, validation, paging/sorting, role checks, structured errors and a Flyway-managed MySQL schema are implemented; four MockMvc integration tests pass against isolated H2. | Exercise the migration and CRUD flows against the project's dedicated MySQL service once its isolated Compose profile is added. | [Student Service](./apps/spring-platform/student-service), [Student schema migration](./apps/spring-platform/student-service/src/main/resources/db/migration/V1__create_student_schema.sql) | P0 | JUnit/MockMvc tests pass on H2; MySQL integration remains to be run. | Partial |
| Student repository search methods | Custom JPQL supports department, case-insensitive name/email and minimum-marks filters with Spring Data paging and sorting; integration coverage exercises filters and paging. | Add explicit sort-order and page-boundary assertions and repository-level tests. | [Student repository](./apps/spring-platform/student-service/src/main/java/com/collegelms/student/repository/StudentRepository.java), [Student integration tests](./apps/spring-platform/student-service/src/test/java/com/collegelms/student/web/StudentControllerIntegrationTest.java) | P1 | Repository tests plus API tests for filters, sorting and page boundaries. | Partial |
| Student JPA relationships and address | Student-to-Department many-to-one / one-to-many and Student-to-Address one-to-one with cascade persistence are implemented and exercised. | Student-to-Course many-to-many remains pending to preserve ownership boundaries with the separate Course Service. | [Student entity](./apps/spring-platform/student-service/src/main/java/com/collegelms/student/model/Student.java), [Address entity](./apps/spring-platform/student-service/src/main/java/com/collegelms/student/model/Address.java), [Department entity](./apps/spring-platform/student-service/src/main/java/com/collegelms/student/model/Department.java) | P1 | JPA integration tests for relationship persistence and queries. | Partial |
| Course Service | Fastify supports role-scoped course CRUD, student enrollment, course lessons and ownership checks. | Spring Course CRUD/search/assignment/enrollment APIs, validation and service tests; existing Fastify catalogue search/pagination remain limited. | [API server](./apps/api/src/server.ts), [course screen](./apps/web/app/courses/%5BcourseId%5D/page.tsx), [Prisma schema](./apps/api/prisma/schema.prisma) | P1 | Spring service CRUD tests and regression tests for existing Fastify course workflows. | Partial |
| Marks Service and examination reporting | Fastify supports assignment grading, timed exam attempts, MCQ scoring and descriptive grading. | Separate Spring Marks Service, marks CRUD, reusable result/grade calculation and grade distribution/report endpoints. | [API server](./apps/api/src/server.ts), [exam screen](./apps/web/app/exams/page.tsx), [Prisma schema](./apps/api/prisma/schema.prisma) | P1 | Unit/integration tests for marks, grades, boundary cases and existing exam workflows. | Partial |
| MySQL service databases | An external `wtn-mysql` container is running on host port 3307; it is not defined or configured by this repository. | Establish ownership/configuration before use; add isolated service database configuration without repurposing the external container or affecting PostgreSQL/volumes. | [Compose](./docker-compose.yml), [API package](./apps/api/package.json) | P0 | Compose config validation and per-service connection/integration tests. | Partial |
| Eureka Discovery Server | A Spring discovery-server application annotation/configuration exists. | Start the server and verify Student, Course, Marks and Gateway registration/configuration. | [Spring platform](./apps/spring-platform) | P1 | Start the stack and verify each registered service in Eureka. | Partial |
| Spring Cloud API Gateway routes | Gateway bootstrap, JWT-related classes and Eureka dependency exist; Next.js still calls Fastify directly at `NEXT_PUBLIC_API_URL`. | Gateway routes for `/api/students/**`, `/api/courses/**` and `/api/marks/**`; preserve legacy LMS routes and define one coherent auth/token boundary. | [Spring platform](./apps/spring-platform), [dashboard](./apps/web/app/page.tsx), [web package](./apps/web/package.json), [API server](./apps/api/src/server.ts) | P0 | Gateway route integration tests and end-to-end calls through the gateway. | Partial |
| OpenFeign, LoadBalancer and discovery-based routing | Feign is enabled in the Spring Course Service, but no `@FeignClient` implementation or service-to-service call was found. | Add Feign clients and load-balanced service calls, with explicit timeout/error behavior. | [Spring platform](./apps/spring-platform) | P1 | Service integration tests with service discovery enabled. | Missing |
| Spring Security and shared JWT authorization | Fastify is the current JWT issuer and enforces `ADMIN`, `FACULTY` and `STUDENT` roles. | Spring/Gateway validation must accept the existing login token and roles rather than introduce a competing login/session system; protect routes and test expired/unauthorized access. | [API server](./apps/api/src/server.ts), [dashboard](./apps/web/app/page.tsx) | P0 | Valid, invalid, expired-token and role-matrix tests through the gateway. | Partial |
| Kafka student registration event | No Kafka configuration, producer, consumer or student registration flow found. | `student-events` topic, registration producer and Marks Service consumer with delivery/error handling. | No Kafka files or registration routes currently exist. | P1 | Kafka integration test verifies event delivery and consumer side effect. | Missing |
| Resilience4J circuit breaker | A Resilience4J dependency is present in the gateway. | Circuit-breaker configuration, thresholds, fallback and observable CLOSED/OPEN/HALF_OPEN behavior for Course Service failures. | [Spring platform](./apps/spring-platform) | P1 | Deterministic tests for state changes, simulated outage and fallback response. | Missing |
| LMS management workspace | Six Next.js management workspaces use Fastify APIs and PostgreSQL, with role-aware navigation, forms, search/filter controls, confirmations and loading/error/empty states. Browser-tested representative student/faculty CRUD, course CRUD and roster changes, lesson CRUD, assignment CRUD/grading, exam authoring/publication/results. | Persistent automated browser suite; exhaustive search/filter, invalid-form, descriptive-exam-grading and tablet/keyboard cases. | [management route](./apps/web/app/manage/%5B%5B...section%5D%5D/page.tsx), [workspace](./apps/web/components/management-workspace.tsx), [management shell](./apps/web/components/management-shell.tsx), [management API helper](./apps/web/components/management-api.ts) | P1 | Browser workflows with admin/faculty/student roles; verify mutations against API/PostgreSQL and remove temporary fixtures. | IMPLEMENTED AND TESTED |
| Student screens and management | Student dashboard and student-facing coursework remain; admin Student directory supports list/search/department/semester filters and create/view/edit/delete. Representative CRUD workflow passed in browser. | Student self-service academic-history screens and pagination; filters not exhaustively exercised. | [dashboard](./apps/web/app/page.tsx), [management workspace](./apps/web/components/management-workspace.tsx), [course screen](./apps/web/app/courses/%5BcourseId%5D/page.tsx) | P1 | Browser tests for filters, forms, empty/error states and CRUD. | PARTIALLY IMPLEMENTED |
| Faculty directory and management | Admin Faculty directory supports list/search/department filter and create/view/edit/delete; representative CRUD workflow passed. | Faculty self-service profile management and a fuller assigned-student/marks-reporting workflow. | [API server](./apps/api/src/server.ts), [management workspace](./apps/web/components/management-workspace.tsx), [Prisma schema](./apps/api/prisma/schema.prisma) | P1 | API/UI tests for profile, course ownership and forbidden access. | PARTIALLY IMPLEMENTED |
| Course catalogue and management UI | Management screen supports course create/view/edit/delete, faculty assignment and enrolled-student add/remove; representative browser workflows passed. | Pagination; exhaustive search/filter cases and broader catalogue UX. | [course screen](./apps/web/app/courses/%5BcourseId%5D/page.tsx), [dashboard](./apps/web/app/page.tsx), [management workspace](./apps/web/components/management-workspace.tsx) | P1 | Browser tests for search, enrollment, permissions and empty/error states. | PARTIALLY IMPLEMENTED |
| Attendance reports and alerts | Faculty attendance session/record APIs and student attendance history exist. | Daily/monthly reporting, trend charts, low-attendance alerts and corresponding screens. | [API server](./apps/api/src/server.ts), [analytics](./apps/web/app/analytics/page.tsx), [Prisma schema](./apps/api/prisma/schema.prisma) | P1 | API aggregation tests and UI tests against recorded data. | Partial |
| Enterprise analytics dashboard | Role-aware dashboard and analytics overview calculate course, attendance, assessment and lesson-completion metrics from PostgreSQL. | Time-series trends, department comparisons, average marks at institutional scope, recent activity, upcoming exam/assignment widgets and at-risk indicators. No evidence of historical trend data or alert rules. | [dashboard](./apps/web/app/page.tsx), [analytics API/UI](./apps/api/src/server.ts), [analytics screen](./apps/web/app/analytics/page.tsx), [Prisma schema](./apps/api/prisma/schema.prisma) | P1 | Query tests with known fixtures; assert metrics and empty-data presentation; browser checks. | Partial |
| Notifications and audit logs | Notification data model exists. | Notification APIs/UI/center, delivery workflow, audit-log model and administration screens. | [Prisma schema](./apps/api/prisma/schema.prisma), [API server](./apps/api/src/server.ts) | P2 | Persistence, authorization and read/unread workflow tests. | Partial |
| Main application shell and responsive UX | Management workspace has a responsive collapsible sidebar/mobile navigation and role-filtered sections; 390px, 768px and 1280px widths showed no horizontal overflow, and the mobile menu opened/closed. Other pages retain separate layouts. | Keyboard/accessibility matrix and consistent shell across legacy pages; profile/notification menus and dark theme. | [root layout](./apps/web/app/layout.tsx), [management shell](./apps/web/components/management-shell.tsx), [styles](./apps/web/app/globals.css), [web routes](./apps/web/app) | P1 | Responsive browser checks at desktop/tablet/mobile widths and keyboard/accessibility tests. | PARTIALLY IMPLEMENTED |
| Typed reusable frontend API client | Management screens share a typed request helper with API error details; other legacy screens still call `fetch` directly. | Migrate remaining pages, add client unit tests and unify gateway configuration. | [management API helper](./apps/web/components/management-api.ts), [dashboard](./apps/web/app/page.tsx), [assignments](./apps/web/app/assignments/page.tsx), [exams](./apps/web/app/exams/page.tsx) | P1 | Client unit tests and mocked API integration tests. | PARTIALLY IMPLEMENTED |
| AI assistant | FastAPI endpoint returns a deterministic educational fallback; UI submits questions and reports service errors. | No topic-specific model integration, streaming, conversation persistence/use, or connected notifications; do not present fallback as generated AI. | [AI service](./apps/ai-service/app/main.py), [assistant screen](./apps/web/app/assistant/page.tsx), [Prisma schema](./apps/api/prisma/schema.prisma) | P2 | API validation/error tests and explicit fallback-mode UI test. | Partial |
| Automated test coverage | 13 Node static tests and 8 live API/PostgreSQL integration tests pass. Frontend/API builds and type check pass; representative management workflows were manually exercised in a browser. | No maintained automated browser suite or component tests; no gateway/Kafka/Resilience4J integration tests. Static source checks alone do not prove runtime behavior. | [static tests](./tests/project-structure.test.mjs), [management integration test](./tests/integration/management-enrollment.integration.test.mjs), [testing guide](./docs/TESTING.md), [workspace manifest](./package.json) | P0 | Execute unit, repository, MockMvc, integration and browser test matrix. | PARTIALLY IMPLEMENTED |
| OpenAPI and Postman | Fastify API reference is documented in Markdown. | Springdoc endpoints and generated Postman collection covering auth, student/course/marks operations and error cases. | [API guide](./docs/API.md), [API server](./apps/api/src/server.ts) | P2 | Validate OpenAPI document and import/run collection tests. | Partial |
| Required project documentation and artifacts | Existing README, architecture, database, API, testing, requirements and changelog docs are present. | Requested `PROJECT_ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `API_DOCUMENTATION.md`, `SETUP_AND_EXECUTION.md`, `TESTING_REPORT.md`, SQL scripts, architecture diagrams, screenshots directory and demo script are not present under those names/locations. This tracker is newly created. | [README](./README.md), [architecture](./docs/ARCHITECTURE.md), [database](./docs/DATABASE.md), [API guide](./docs/API.md), [testing guide](./docs/TESTING.md) | P2 | Check every artifact exists, matches implemented behavior and has reproducible steps. | Partial |

## Latest verification results

- `corepack pnpm test:static`: 13 passed, 0 failed.
- `corepack pnpm test:integration`: 8 passed, 0 failed against live Fastify/PostgreSQL.
- `corepack pnpm --filter @lms/web exec tsc --noEmit`: passed.
- `corepack pnpm --filter @lms/api build`: passed.
- `corepack pnpm --filter @lms/web build`: passed; `/manage/[[...section]]` included.
- `corepack pnpm --filter @lms/api exec prisma migrate status`: database reachable; 1 migration found and schema up to date.
- Browser workflows: student/faculty CRUD; course create/edit/detail and enrollment add/remove; lesson create/edit/delete; assignment create/edit and grade save/readback (45/50); exam question authoring/edit, publish/unpublish, existing results view and safe delete passed.
- Role/responsive checks: faculty navigation showed teaching resources only; Student access to `/manage/students` was denied; 390px, 768px and 1280px management views had no horizontal overflow; mobile navigation opened/closed.
- Temporary management fixtures were removed and verified absent; the seeded student/course and baseline examination's existing attempt were preserved.
- A lesson create/delete probe emitted no controlled-input warnings. Browser telemetry reported `net::ERR_ABORTED` for some DELETE requests despite successful UI refresh and confirmed database mutations.
- Spring Maven tests were not run in this turn; an attempted container image pull exceeded the wait window. Existing surefire XML is prior evidence, not a current test run.
- No schema migration was required. Do not modify or repurpose the external MySQL container as part of this work.

See [PROJECT_VERIFICATION_REPORT.md](./PROJECT_VERIFICATION_REPORT.md) for the full evidence and [NEXT_IMPLEMENTATION_PLAN.md](./NEXT_IMPLEMENTATION_PLAN.md) for the next phases.
