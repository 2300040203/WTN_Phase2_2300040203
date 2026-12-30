# Spring service platform

This is an additive Java 21/Maven workspace. The current Fastify API remains the LMS login/token issuer. Spring Gateway and the three domain services validate the same HS256 access tokens using `JWT_ACCESS_SECRET`; this workspace does not create a second login system.

Spring Boot 4.2.1 is paired with Spring Cloud 2026.0.1. The Spring Boot and Spring Cloud project compatibility pages list this generation; Java 21 is the configured build/runtime target.

The host currently has Java 25 and no Maven executable. Build with the `maven:3.9.11-eclipse-temurin-21` image (see the project Compose profile) rather than changing or uninstalling the host JDK. Local Maven commands may also be used from a Java 21 environment:

```powershell
mvn -f apps/spring-platform/pom.xml test
```

Services are isolated from the existing PostgreSQL service and the external `wtn-mysql` container. Start the dedicated Wipro MySQL database only with `docker-compose.wipro.yml`; it uses its own named volume and host port 3308.

## Student Service

The Student Service exposes JWT-protected endpoints at `/api/v1/students`:

- `GET /api/v1/students`: paged search using optional `name`/`studentName`, `departmentId` and `minMarks` filters. Pagination defaults to page 0 and 20 records; page size is limited to 100. Sortable fields include `studentName`, `firstName`, `lastName`, `email`, `marks`, `semester`, `createdAt` and `updatedAt`.
- `GET /api/v1/students/{id}`: retrieve a student.
- `POST /api/v1/students`: create a student (ADMIN).
- `PUT /api/v1/students/{id}`: replace a student's editable fields (ADMIN).
- `DELETE /api/v1/students/{id}`: delete a student (ADMIN).
- `GET /api/v1/departments`: list departments (ADMIN/FACULTY).
- `POST /api/v1/departments`: create or retrieve a department by name (ADMIN).

ADMIN and FACULTY can read the directory; only ADMIN can create, update or delete students. Student payloads accept `studentName` or the compatible `firstName`/`lastName` fields, an optional department ID/name, course IDs for enrollment, marks, semester and a nested address. Invalid fields and marks outside 0-100 return HTTP 400, unknown records return 404 and duplicate email addresses return 409. Springdoc serves OpenAPI JSON at `/v3/api-docs` and Swagger UI at `/swagger-ui.html`.

The Student MySQL schema is managed by versioned Flyway migrations under `student-service/src/main/resources/db/migration`; Hibernate validates rather than alters the schema. Integration tests use an isolated in-memory H2 database and do not modify any external MySQL or PostgreSQL data.

### Isolated MySQL setup

1. Copy `.env.example` to `.env` inside `apps/spring-platform` and replace both password placeholders.
2. From the repository root, run `docker compose --env-file apps/spring-platform/.env -f apps/spring-platform/docker-compose.wipro.yml up -d`.
3. Set `MYSQL_HOST=localhost`, `MYSQL_PORT=3308`, `MYSQL_DATABASE=studentdb`, `MYSQL_USER=wipro_app`, and `WIPRO_MYSQL_PASSWORD` when starting each Spring service.
4. Use `docker compose --env-file apps/spring-platform/.env -f apps/spring-platform/docker-compose.wipro.yml down` to stop it. Do not pass `-v`; the dedicated volume retains the service database.

The Compose file does not refer to, recreate, or remove the LMS PostgreSQL or external MySQL containers/volumes.

References:

- [Spring Boot](https://spring.io/projects/spring-boot)
- [Spring Cloud compatibility](https://spring.io/projects/spring-cloud)
- [Spring Boot system requirements](https://docs.spring.io/spring-boot/system-requirements.html)
