# Architecture

```mermaid
flowchart TD
  U[Admin / Faculty / Student] --> WEB[Next.js Web App]
  WEB --> API[Fastify REST API]
  API --> DB[(PostgreSQL)]
  API --> OBJ[(MinIO Object Storage)]
  API --> AI[FastAPI AI Service]
  AI --> LLM[LLM provider / local model]
```

## Architectural style
A modular monolith is used for the core API. The optional AI service is isolated behind an HTTP boundary so the LMS remains usable if AI is offline.

## Backend modules
- auth: demo authentication and identity
- departments: academic department listing
- courses: course listing and creation
- health: liveness and readiness endpoint

## Data ownership
PostgreSQL stores structured academic data. Object storage stores uploaded files. Database rows store object keys and metadata, not file contents.
