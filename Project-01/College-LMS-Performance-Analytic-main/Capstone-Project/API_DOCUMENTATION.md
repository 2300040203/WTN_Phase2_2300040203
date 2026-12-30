# API Documentation

## Existing Fastify LMS API

Base URL: `http://localhost:4000/api/v1`

Existing authentication, registration, course, assignment, examination and analytics routes are documented in `docs/API.md`.

## Spring API Gateway

Base URL: `http://localhost:8080`

| Route | Spring service |
|---|---|
| `/api/v1/students/**`, `/api/v1/departments/**` | Student Service |
| `/api/v1/courses/**` | Course Service |
| `/api/v1/marks/**` | Marks Service |

Spring endpoints accept the existing Fastify HS256 JWT in `Authorization: Bearer <accessToken>`.

Swagger:

- Student: `http://localhost:8081/swagger-ui.html`
- Course: `http://localhost:8082/swagger-ui.html`
- Marks: `http://localhost:8083/swagger-ui.html`
