# Vehicle Rental Management System

Production-oriented vehicle rental platform built as an independently deployable microservices system.

## Technology stack

| Area | Technology |
|---|---|
| Frontend | React.js, Vite |
| Backend | Java 21, Spring Boot |
| Security | Spring Security, JWT |
| Persistence | MySQL 8, Spring Data JPA |
| Messaging | Apache Kafka |
| Service discovery | Netflix Eureka |
| API routing | Spring Cloud Gateway |
| Build | Maven |
| Containers | Docker, Docker Compose |
| Testing | JUnit 5, Mockito |
| API documentation | Swagger/OpenAPI |

## Repository layout

```text
vehicle-rental-management/
├── frontend/                  # React/Vite application
├── backend/                   # Spring Boot microservices
├── infrastructure/            # Docker, database, and Kafka configuration
├── documentation/             # Architecture and engineering documents
├── scripts/                   # Developer automation
├── docker-compose.yml         # Local infrastructure orchestration
├── README.md
└── .gitignore
```

## Initial architecture

The system will use a layered microservices architecture behind Spring Cloud Gateway. Eureka will provide service discovery, and Kafka will carry domain events between services. Every service will own an independent database and communicate through versioned REST APIs or published domain events.

The initial plan separates concerns as follows:

- Customer-facing React application
- API Gateway
- Service Registry
- Authentication and authorization service
- Vehicle inventory service
- Rental booking and lifecycle service
- Optional later services may include payment and notification processing

REST controllers will return DTOs. JPA entities remain inside the persistence layer and will never be exposed as REST response or request models.

See [architecture documentation](documentation/ARCHITECTURE.md), [development roadmap](documentation/ROADMAP.md), and [project conventions](documentation/CONVENTIONS.md).

## Prerequisites

Install the following tools before backend and infrastructure development:

- Java 21 JDK
- Maven 3.9+
- Node.js 20 LTS or later
- npm 10+
- Docker Desktop or Docker Engine
- Docker Compose v2
- Git
- MySQL 8 (if running locally outside Docker)

Never commit passwords, JWT signing keys, database credentials, or API secrets. Supply secrets through environment variables or a secret manager.

## Environment setup

Copy an environment template when one is added in a later milestone:

```powershell
Copy-Item .env.example .env
```

This initialization does not start an application or create business services.

## Planned verification commands

Run these commands after each implementation milestone:

```powershell
java -version
mvn -version
node --version
npm --version
docker --version
docker compose version
```

Backend unit tests:

```powershell
cd backend
mvn test
```

Frontend build:

```powershell
cd frontend
npm install
npm run build
```

## Security baseline

- JWT access tokens and refresh-token policy will be finalized in the authentication milestone.
- Passwords will be hashed with an approved Spring Security encoder.
- Gateway and downstream services will validate authorization consistently.
- CORS, HTTPS termination, and rate limiting will be configured per environment.
- Production secrets must come from environment variables or a secret manager.

## Development status

This repository is initialized with directories and architecture documentation only. Business logic and microservice implementations are intentionally deferred.

## Implemented service status

| Service | Port | Status |
|---|---:|---|
| Discovery Server | 8761 | Implemented |
| API Gateway | 8080 | Implemented |
| Auth Service | 8081 | Implemented |
| User Service | 8082 | Implemented |
| Vehicle Service | 8083 | Implemented |
| Booking Service | 8084 | Implemented |
