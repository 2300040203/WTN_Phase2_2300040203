<div align="center">

# College LMS Performance Analytics

**A role-aware learning management and academic analytics platform**

[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?logo=github)](https://github.com/2300040203/College-LMS-Performance-Analytic)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.1-6DB33F?logo=springboot)](https://spring.io/projects/spring-boot)
[![Fastify](https://img.shields.io/badge/Fastify-5-000000?logo=fastify)](https://fastify.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql)](https://www.postgresql.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql)](https://www.mysql.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)](https://www.docker.com/)

**Created and developed by [KASANNENI ASWINI](https://github.com/2300040203)**

</div>

## Contents

- [Executive Overview](#executive-overview)
- [Product Vision](#product-vision)
- [Core Capabilities](#core-capabilities)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Microservices](#microservices)
- [Database Architecture](#database-architecture)
- [Authentication and Security](#authentication-and-security)
- [API Documentation](#api-documentation)
- [Kafka Event Workflow](#kafka-event-workflow)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Configuration](#environment-configuration)
- [Docker and Local Development](#docker-and-local-development)
- [Testing](#testing)
- [Screenshots and Demonstration](#screenshots-and-demonstration)
- [Deployment](#deployment)
- [Known Limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Project Ownership](#project-ownership)

## Executive Overview

**College LMS Performance Analytics** is a full-stack academic platform for Administrators, Faculty and Students. It combines a PostgreSQL-backed Fastify application with an additive Spring Boot microservices platform, providing role-based learning operations, academic management and performance analytics.

The repository includes:

- A Next.js 15 and React 19 web application.
- A Fastify 5 REST API with Prisma and PostgreSQL.
- Spring Student, Course and Marks services.
- Eureka service discovery and Spring Cloud API Gateway.
- JWT authorization shared across Fastify and Spring services.
- Redpanda/Kafka student-event communication.
- Resilience4J circuit-breaker support.
- Swagger/OpenAPI, Postman, Playwright and Maven verification assets.

This project is intended for local demonstration and Wipro TalentNext academic evaluation. It is not presented as a production SaaS deployment.

## Product Vision

### Problem

Academic operations often distribute students, courses, attendance, assignments, examinations and marks across disconnected tools. Fragmented data limits role-specific visibility and increases manual reporting effort.

### Solution

The platform provides a unified interface for core LMS workflows and separates the Wipro microservices exercise into independent Spring services. Its role model supports:

| Role | Primary Capabilities |
|---|---|
| Administrator | Manage students, faculty, departments, courses, users and academic records |
| Faculty | Manage courses, lessons, assignments, examinations, marks and attendance |
| Student | View courses and lessons, submit work, complete lessons and review results |

## Core Capabilities

| Area | Implemented Capability |
|---|---|
| Authentication | Student registration, login, Argon2 password verification and JWT bearer authentication |
| Authorization | Fastify role checks and Spring `@PreAuthorize` rules for Admin, Faculty and Student |
| Student Management | Student and faculty CRUD, department and profile records |
| Course Management | Course CRUD, publication state, enrollment and course rosters |
| Learning Progress | Lesson CRUD and persisted student lesson completion |
| Assignments | Assignment CRUD, submission, review and grading |
| Examinations | Exam authoring, timed attempts, automatic/descriptive grading workflows |
| Marks | Spring Marks Service CRUD with role and student ownership controls |
| Attendance | Session creation, attendance recording and student attendance history |
| Analytics | Role-scoped dashboards and course, lesson, assignment and attendance metrics |
| API Gateway | Eureka-aware routing for Student, Course and Marks APIs |
| Event Communication | Student registration events delivered through Kafka/Redpanda |
| Documentation | Swagger/OpenAPI, Postman collection and Wipro submission documents |
| Quality | Node static tests, live API integration tests, Playwright and Spring Maven tests |

## System Architecture

```mermaid
flowchart LR
    Browser[Web Browser]

    subgraph Frontend
        Web[Next.js 15 + React 19]
    end

    subgraph Core LMS
        API[Fastify REST API]
        PG[(PostgreSQL 16)]
        MinIO[(MinIO)]
        AI[FastAPI Assistant]
    end

    subgraph Spring Platform
        Gateway[Spring Cloud API Gateway]
        Eureka[Eureka Discovery Server]
        Student[Student Service]
        Course[Course Service]
        Marks[Marks Service]
        StudentDB[(MySQL studentdb)]
        CourseDB[(MySQL course_db)]
        MarksDB[(MySQL marks_db)]
        Broker[(Redpanda / Kafka)]
    end

    Browser --> Web
    Web --> API
    API --> PG
    API --> MinIO
    API --> AI

    Web --> Gateway
    Gateway --> Eureka
    Eureka --> Student
    Eureka --> Course
    Eureka --> Marks

    Student --> StudentDB
    Course --> CourseDB
    Marks --> MarksDB

    Student -->|student-events| Broker
    Broker --> Marks
    Course -->|OpenFeign| Student
```

The core LMS API and Spring platform are separate application boundaries. Fastify remains the existing login and JWT issuer. Spring services and the API Gateway validate the same shared HS256 access-secret configuration.

## Technology Stack

### Presentation Layer

| Technology | Purpose |
|---|---|
| Next.js 15 | App Router, server and client rendering |
| React 19 | Interactive role-based interfaces |
| TypeScript 5.7 | Typed frontend implementation |
| Tailwind CSS 3.4 | Application styling |
| Playwright | Responsive browser automation |

### Core Application Layer

| Technology | Purpose |
|---|---|
| Node.js 22 | JavaScript runtime |
| Fastify 5 | REST API framework |
| Prisma 6 | PostgreSQL ORM |
| Zod | Fastify request validation |
| Argon2 | Password hashing |
| @fastify/jwt | JWT issuance and verification |
| FastAPI | Deterministic optional assistant service |

### Microservices Layer

| Technology | Purpose |
|---|---|
| Java 21 | Configured Spring build target |
| Spring Boot 4.2.1 | Microservice applications |
| Spring Cloud 2026.0.1 | Eureka, Gateway, LoadBalancer and OpenFeign |
| Spring Data JPA | MySQL persistence |
| Spring Security | JWT and role authorization |
| Springdoc OpenAPI | API documentation |
| Resilience4J | Circuit-breaker behavior |

### Data and Infrastructure

| Technology | Purpose |
|---|---|
| PostgreSQL 16 | Core LMS relational data |
| MySQL 8.4 | Isolated Spring service databases |
| Flyway | Student Service migrations |
| Docker Compose | Local infrastructure |
| Redpanda | Kafka-compatible event broker |
| MinIO | Object-storage integration |

## Microservices

| Service | Default Port | Responsibility |
|---|---:|---|
| Discovery Server | `8761` | Eureka service registry |
| API Gateway | `8080` | JWT-protected Spring route forwarding |
| Student Service | `8081` | Student and department CRUD |
| Course Service | `8082` | Course catalogue and enrollment operations |
| Marks Service | `8083` | Marks CRUD and student-event notifications |

### Communication Patterns

- Eureka provides service registration and discovery.
- Spring Cloud LoadBalancer resolves registered service instances.
- OpenFeign implements Course-to-Student service calls.
- Kafka transports asynchronous student registration events.
- Resilience4J protects Course enrollment calls that depend on the Student Service.
- Spring Security validates the shared Fastify-issued JWT.

## Database Architecture

### PostgreSQL

The executable Prisma schema is located at `apps/api/prisma/schema.prisma`.

Core entities include:

- Users and roles.
- Students and faculty.
- Departments and subjects.
- Academic years and semesters.
- Courses and enrollments.
- Lessons and learning progress.
- Materials.
- Assignments and submissions.
- Exams, questions and attempts.
- Attendance sessions and records.
- Notifications.
- AI conversations and messages.

### MySQL

The Wipro Compose environment provides isolated Spring databases:

| Database | Owning Service |
|---|---|
| `studentdb` | Student Service |
| `course_db` | Course Service |
| `marks_db` | Marks Service |

The Spring services use their own schemas and do not reset or reuse the existing LMS PostgreSQL volume.

## Authentication and Security

The main API:

- Verifies passwords with Argon2.
- Signs short-lived HS256 access tokens.
- Returns user ID, name, email, role and applicable student ID claims.
- Applies protected-route and role middleware in Fastify.
- Stores the browser session token in session storage.

The Spring platform:

- Validates the same access secret.
- Converts the JWT `role` claim into Spring roles.
- Applies role checks on Student, Course and Marks controllers.
- Restricts student mark queries and detail responses to the authenticated student's identity.
- Uses stateless Spring Security configuration.

Before production deployment, additional controls should include refresh-token rotation, revocation, login throttling, managed secrets, PII review and formal security auditing.

## API Documentation

### Core API

Base URL:

```text
http://localhost:4000/api/v1
```

Representative route groups:

| Area | Routes |
|---|---|
| Authentication | `POST /auth/login`, `POST /auth/register` |
| Identity | `GET /users/me` |
| Analytics | `GET /dashboard/summary`, `GET /analytics/overview` |
| Students | `GET/POST/PATCH/DELETE /students/*` |
| Faculty | `GET/POST/PATCH/DELETE /faculty/*` |
| Courses | `GET/POST/PATCH/DELETE /courses/*` |
| Lessons | `GET/POST/PATCH/DELETE /lessons/*`, `POST /lessons/:lessonId/complete` |
| Assignments | `GET/POST/PATCH/DELETE /assignments/*`, `POST /assignments/:assignmentId/submit` |
| Examinations | `GET/POST/PATCH/DELETE /exams/*`, `POST /exams/:examId/start`, `POST /exams/:examId/submit` |
| Attendance | `POST /attendance/sessions`, `POST /attendance/sessions/:sessionId/records`, `GET /attendance/me` |

Supporting references:

- [API Guide](docs/API.md)
- [Wipro API Documentation](docs/wipro-submission/07_API_DOCUMENTATION.md)
- [Postman Collection](postman/wipro-lms.postman_collection.json)

### Spring API

| Service | Path Prefix | Documentation |
|---|---|---|
| Student | `/api/v1/students`, `/api/v1/departments` | `/v3/api-docs`, `/swagger-ui.html` |
| Course | `/api/v1/courses` | `/v3/api-docs`, `/swagger-ui.html` |
| Marks | `/api/v1/marks`, `/api/v1/events`, `/api/v1/notifications` | `/v3/api-docs`, `/swagger-ui.html` |

## Kafka Event Workflow

```mermaid
sequenceDiagram
    participant S as Student Service
    participant R as Redpanda / Kafka
    participant M as Marks Service

    S->>R: Publish StudentRegisteredEvent
    R-->>M: Deliver student-events message
    M->>M: Deserialize and validate event
    M->>M: Persist notification and update latest event
```

The Wipro infrastructure profile defines the `student-events` topic and exposes Redpanda on host port `19092`.

## Project Structure

```text
college-lms/
├── apps/
│   ├── api/                    # Fastify API and Prisma
│   ├── web/                    # Next.js application
│   ├── ai-service/             # Deterministic FastAPI assistant
│   └── spring-platform/
│       ├── discovery-server/
│       ├── api-gateway/
│       ├── student-service/
│       ├── course-service/
│       ├── marks-service/
│       └── platform-common/
├── docs/
│   └── wipro-submission/
├── postman/
├── prisma/
├── tests/
├── docker-compose.yml
├── package.json
└── pnpm-workspace.yaml
```

## Prerequisites

| Requirement | Recommended Version |
|---|---|
| Node.js | 22 LTS |
| pnpm | 9.15.0 |
| Docker Desktop | Current supported release |
| Java | 21 |
| Maven | 3.9.11 or compatible |
| Python | 3.11+ for the optional AI service |

## Installation

```powershell
git clone https://github.com/2300040203/College-LMS-Performance-Analytic.git
cd College-LMS-Performance-Analytic
corepack enable
corepack pnpm install
```

Create local environment files:

```powershell
Copy-Item .env.example apps/api/.env
Copy-Item apps/web/.env.local.example apps/web/.env.local
Copy-Item apps/spring-platform/.env.example apps/spring-platform/.env
```

Replace placeholders with local values. Never commit `.env` or `.env.local` files.

## Environment Configuration

### Main API

`apps/api/.env`:

```dotenv
DATABASE_URL="postgresql://<user>:<password>@localhost:5434/<database>?schema=public"
JWT_ACCESS_SECRET="<minimum-32-character-random-secret>"
JWT_REFRESH_SECRET="<separate-random-secret>"
API_PORT=4000
WEB_ORIGIN="http://localhost:3000"
NEXT_PUBLIC_API_URL="http://localhost:4000/api/v1"
AI_SERVICE_URL="http://localhost:8000"
```

The shared JWT secret must match the Spring service and gateway runtime environment.

### Web Application

`apps/web/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL="http://localhost:4000/api/v1"
NEXT_PUBLIC_AI_URL="http://localhost:8000"
NEXT_PUBLIC_SPRING_GATEWAY_URL="http://localhost:8080"
```

### Spring Platform

`apps/spring-platform/.env`:

```dotenv
WIPRO_MYSQL_ROOT_PASSWORD="<local-root-password>"
WIPRO_MYSQL_PASSWORD="<local-application-password>"
```

Set Spring runtime variables in the shell:

```powershell
$env:JWT_ACCESS_SECRET="<same secret as apps/api/.env>"
$env:MYSQL_HOST="localhost"
$env:MYSQL_PORT="3308"
$env:MYSQL_DATABASE="studentdb"
$env:MYSQL_USER="wipro_app"
$env:WIPRO_MYSQL_PASSWORD="<local-application-password>"
$env:KAFKA_BOOTSTRAP_SERVERS="localhost:19092"
$env:EUREKA_URL="http://localhost:8761/eureka/"
```

## Docker and Local Development

Start core PostgreSQL:

```powershell
docker compose up -d postgres
```

Generate and seed the Prisma database:

```powershell
corepack pnpm db:generate
corepack pnpm db:migrate
corepack pnpm db:seed
```

Start the core application:

```powershell
corepack pnpm dev
```

Application endpoints:

| Application | URL |
|---|---|
| Web | `http://localhost:3000` |
| Fastify API | `http://localhost:4000` |
| Fastify Health | `http://localhost:4000/api/v1/health` |
| Eureka | `http://localhost:8761` |
| API Gateway | `http://localhost:8080` |

Start Wipro infrastructure:

```powershell
docker compose --env-file apps/spring-platform/.env `
  -f apps/spring-platform/docker-compose.wipro.yml `
  up -d
```

Do not use volume-removal options that reset existing database data.

Start optional AI service:

```powershell
cd apps/ai-service
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The AI service is a starter fallback and does not claim a connected external language model.

Start Spring modules using Java 21 or Maven inside a Java 21 container:

```powershell
mvn -f apps/spring-platform/pom.xml -pl platform-common -am install -DskipTests
mvn -f apps/spring-platform/pom.xml -pl discovery-server spring-boot:run
mvn -f apps/spring-platform/pom.xml -pl student-service spring-boot:run
mvn -f apps/spring-platform/pom.xml -pl course-service spring-boot:run
mvn -f apps/spring-platform/pom.xml -pl marks-service spring-boot:run
mvn -f apps/spring-platform/pom.xml -pl api-gateway spring-boot:run
```

Containerized Maven verification:

```powershell
docker run --rm -v "${PWD}/apps/spring-platform:/workspace" -w /workspace `
  maven:3.9.11-eclipse-temurin-21 mvn test
```

## Testing

### Test Commands

```powershell
corepack pnpm test:static
corepack pnpm test:integration
corepack pnpm test:e2e
corepack pnpm -r build
mvn -f apps/spring-platform/pom.xml test
```

The live Node integration suite requires the Fastify API and PostgreSQL.

### Verified Results

| Check | Result |
|---|---|
| Node static tests | 16 passed |
| Live Node integration tests | 8 passed |
| Playwright E2E | 9 passed across desktop, tablet and mobile |
| Spring Maven tests | 12 passed |
| Fastify build | Passed |
| Next.js production build | Passed |
| PostgreSQL live integration | Passed |
| Eureka live registration | Passed |
| Direct Spring Student/Course/Marks API authorization | Passed |
| Gateway Student/Course/Marks authorization | Passed |
| Redpanda cluster | Healthy |
| Spring OpenAPI JSON | Available |
| Marks Swagger UI | Available |

For exact evidence, see:

- [Test Execution Report](docs/wipro-submission/TEST_EXECUTION_REPORT.md)
- [Final Project Completion Report](docs/wipro-submission/FINAL_PROJECT_COMPLETION_REPORT.md)
- [Wipro Compliance Gap Audit](docs/wipro-submission/FINAL_COMPLIANCE_GAP_AUDIT.md)

## Screenshots and Demonstration

Genuine browser evidence is included in `docs/wipro-submission/screenshots/`.

| Evidence | Preview |
|---|---|
| Login | [login.png](docs/wipro-submission/screenshots/login.png) |
| Admin Dashboard | [admin-dashboard.png](docs/wipro-submission/screenshots/admin-dashboard.png) |
| Faculty Dashboard | [faculty-dashboard.png](docs/wipro-submission/screenshots/faculty-dashboard.png) |
| Student Desktop | [student-dashboard-desktop.png](docs/wipro-submission/screenshots/student-dashboard-desktop.png) |
| Course Management | [course-management-faculty.png](docs/wipro-submission/screenshots/course-management-faculty.png) |
| Marks Desktop | [marks-management-desktop-authenticated.png](docs/wipro-submission/screenshots/marks-management-desktop-authenticated.png) |
| Eureka | [eureka.png](docs/wipro-submission/screenshots/eureka.png) |
| Swagger | [marks-swagger.png](docs/wipro-submission/screenshots/marks-swagger.png) |
| Demonstration | [wipro-final-demo.webm](docs/wipro-submission/demo/wipro-final-demo.webm) |

Additional inventory:

- [Screenshot Inventory](docs/wipro-submission/SCREENSHOTS_INVENTORY.md)

## Screenshots / Application Evidence

Actual browser evidence captured from the running College LMS application is stored in `screenshots/`. Demo credentials and seeded personal data are blurred in the evidence files.

| Evidence | Screenshot |
|---|---|
| Login page before authentication | [01-login-page.png](screenshots/01-login-page.png) |
| Invalid credentials validation | [02-login-validation.png](screenshots/02-login-validation.png) |
| Successful login | [03-login-success.png](screenshots/03-login-success.png) |
| Authenticated dashboard | [04-dashboard.png](screenshots/04-dashboard.png) |
| Main application navigation | [05-navigation.png](screenshots/05-navigation.png) |
| Application after logout | [06-logout.png](screenshots/06-logout.png) |
| Responsive mobile/tablet view | [07-responsive-view.png](screenshots/07-responsive-view.png) |

The evidence was captured from the local running application at `http://localhost:3000` using the seeded student account. The successful login response was HTTP 200. Invalid credentials returned HTTP 401 with `INVALID_CREDENTIALS`.

## Deployment

No production deployment pipeline or hosted deployment URL is included.

Before deployment:

1. Replace development credentials and sample secrets.
2. Configure managed PostgreSQL and MySQL instances.
3. Store secrets in a managed secrets system.
4. Restrict database, broker and object-storage network access.
5. Configure HTTPS and a reverse proxy.
6. Configure backups and restore testing.
7. Add centralized logging, metrics and alerts.
8. Add CI/CD for builds, tests and container publication.
9. Configure formal CORS and security-header policies.
10. Complete privacy and penetration review.

## Known Limitations

- The Fastify LMS and Spring platform are separate application boundaries.
- The AI assistant is deterministic fallback behavior, not a connected external model.
- No refresh-token rotation or account lockout is implemented.
- Notification and audit workflows remain incomplete.
- No production CI/CD pipeline or container deployment package is included.
- No license file is currently present.
- Full predictive or historical analytics is not implemented.
- Accessibility testing is limited to responsive browser coverage and requires a formal audit.
- Docker Compose credentials are development defaults and must not be reused in production.

## Roadmap

- Add refresh-token rotation and revocation.
- Add account lockout and login throttling.
- Unify core LMS and Spring domain data ownership.
- Add notification read/unread workflows and audit logs.
- Add optional topic-aware AI model integration.
- Add long-term analytics and at-risk indicators.
- Add automated accessibility testing.
- Add container images and production manifests.
- Add CI/CD, secrets management and dependency scanning.
- Add an organization-approved open-source license.

## Contributing

Contributions should be focused, reviewed and tested.

1. Create a feature or fix branch.
2. Preserve existing database volumes and seeded data.
3. Add or update focused tests.
4. Run static tests, live integration tests, builds and relevant browser/Spring suites.
5. Do not commit `.env`, `.env.local`, credentials or database dumps.
6. Do not reset database volumes or force-push existing history.
7. Update directly affected documentation.

## Project Ownership

**Project:** College LMS Performance Analytics  
**Creator and Developer:** KASANNENI ASWINI  
**Repository:** [College-LMS-Performance-Analytic](https://github.com/2300040203/College-LMS-Performance-Analytic)
